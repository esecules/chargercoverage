import csv
import logging
import os
from typing import Any, List, NamedTuple

import h3
import psycopg
from black.trans import Callable

from . import config
from .model import NetworkStateCount, NetworkInfo, EvseLevelCount, H3Count


class RelativeSeconds(logging.Formatter):
    def format(self, record):
        record.relativeCreated = record.relativeCreated // 1000
        return super().format(record)


formatter = RelativeSeconds(
    "%(relativeCreated)ds [%(process)d] %(levelname)s %(message)s"
)

logging.basicConfig(level=logging.INFO)
logging.root.handlers[0].setFormatter(formatter)
logger = logging.getLogger(__name__)


def ensure_road_network():
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            query = """
            INSERT INTO station_reachability_h3 (
                SELECT h3, 0, BOOL_AND(distance_inc_ferry), 0 FROM station_reachability_h3 GROUP BY h3
            ) ON CONFLICT (h3, source_h3) DO NOTHING;
            """
            cur.execute(query)


def get_stations():
    params = config()
    logger.info("Getting stations")
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            cur.execute(f"""
                        SELECT ARRAY_AGG(s.id) as ids, s.h3
                        FROM station s 
                        WHERE NOT s.reachability_calculated
                          AND id != -1
                        GROUP BY h3
                        ORDER BY ST_Y(ST_Centroid(h3_cell_to_boundary_geometry(h3::h3index))) DESC,  -- north to south
                                 ST_X(ST_Centroid(h3_cell_to_boundary_geometry(h3::h3index))) ASC;
                        """)
            result = cur.fetchall()
            return result


def get_stations_reaching_cell(
    cell: int,
    km_limit: int,
    dc_min: int,
    l2_min: int,
    l1_min: int,
    include_ferry: bool,
    networks: str,
):
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            networks_clause = f"AND s.network IN ({networks})" if networks else ""
            ferry_clause = "" if include_ferry else "AND NOT distance_inc_ferry"
            cur.execute(f"""
                            SELECT 
                                sum(1) as station_count,
                                s.h3 as station_cell,
                                MIN(sr.distance) * 100 as "min"
                            FROM station_reachability_h3 sr
                            INNER JOIN station s ON sr.source_h3 = s.h3
                            WHERE
                                sr.h3 = {cell}
                                AND s.dc_count >= {dc_min}
                                AND s.l2_count >= {l2_min}
                                AND s.l1_count >= {l1_min}
                                AND sr.distance <= {km_limit * 10}
                                AND s.id != -1
                                {networks_clause}
                                {ferry_clause}
                            GROUP BY station_cell;
                        """)
            result = cur.fetchall()
            return result


def get_station_networks():
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""SELECT network, count(*) AS c FROM station WHERE network != 'ROAD NETWORK' GROUP BY network ORDER BY c DESC;"""
            )
            result = cur.fetchall()
            return result


def get_network_info(network: str):
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT count(*) as ct, state, country FROM station WHERE network = %s GROUP BY state, country ORDER BY ct DESC",
                (network,),
            )
            state_counts = list(
                map(
                    lambda row: NetworkStateCount(row[0], row[1], row[2]),
                    cur.fetchall(),
                )
            )
            cur.execute(
                "SELECT sum(dc_count), sum(l2_count), sum(l1_count) FROM station WHERE network = %s",
                (network,),
            )
            evse_counts: tuple[str, str, str] = cur.fetchall()[0]
            evse_levels = EvseLevelCount(*(int(count or 0) for count in evse_counts))
            cur.execute(
                "SELECT count(1), h3 FROM station WHERE network = %s GROUP BY h3;",
                (network,),
            )
            station_cells: list[H3Count] = list(
                map(
                    lambda row: H3Count(int(row[0]), h3.int_to_str(row[1])),
                    cur.fetchall(),
                )
            )
            return NetworkInfo(network, state_counts, evse_levels, station_cells)


def mark_stations_calculated(station_cell: int):
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""UPDATE station SET reachability_calculated = TRUE WHERE h3 = {station_cell}"""
            )


def insert_stations_afdc():
    params = config()
    logger.info("Inserting stations")
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            file = os.environ["STATIONS_FILENAME"]
            with open(file) as csvfile:
                inserted_rows = 0
                stationreader = csv.DictReader(csvfile, delimiter=",", quotechar='"')
                for row in stationreader:
                    ev_network = (
                        f"""'{row['EV Network']}'"""
                        if row["Fuel Type Code"] == "ELEC"
                        else "NULL"
                    )
                    dc_fast = get_evse(row, "EV DC Fast Count")
                    l2 = get_evse(row, "EV Level2 EVSE Num")
                    l1 = get_evse(row, "EV Level1 EVSE Num")
                    open_date = (
                        "'" + row["Open Date"] + "'" if row["Open Date"] else "NULL"
                    )
                    date_last_confirmed = (
                        "'" + row["Date Last Confirmed"] + "'"
                        if row["Date Last Confirmed"]
                        else "NULL"
                    )
                    query = f"""INSERT INTO station (id, network, fuel_type, dc_count, l2_count, l1_count, country, "state", access, restricted_access, workplace_access, open_date, date_last_confirmed, geom, geog, file, h3) VALUES (
                                    {row['ID']},
                                    {ev_network},
                                    '{row['Fuel Type Code']}',
                                    {dc_fast},
                                    {l2},
                                    {l1},
                                    '{row['Country']}',
                                    '{row['State']}',
                                    '{row['Groups With Access Code'].lower()}',
                                    {bool(row['Restricted Access'].lower())},
                                    {bool(row['EV Workplace Charging'].lower())},
                                    {open_date},
                                    {date_last_confirmed},
                                    ST_SetSRID(ST_MakePoint({row['Longitude']}, {row['Latitude']}), 4326),
                                    ST_SetSRID(ST_MakePoint({row['Longitude']}, {row['Latitude']}), 4326)::geography,
                                    '{file}',
                                    {h3.str_to_int(h3.latlng_to_cell(float(row['Latitude']), float(row['Longitude']), 5))}
                                ) ON CONFLICT (id)
                            DO UPDATE
                            SET
                                network = EXCLUDED.network,
                                dc_count = EXCLUDED.dc_count,
                                l2_count = EXCLUDED.l2_count,
                                l1_count = EXCLUDED.l1_count,
                                country = EXCLUDED.country,
                                "state" = EXCLUDED.state,
                                access = EXCLUDED.access,
                                restricted_access = EXCLUDED.restricted_access,
                                workplace_access = EXCLUDED.workplace_access,
                                open_date = EXCLUDED.open_date,
                                date_last_confirmed = EXCLUDED.date_last_confirmed,
                                geom = EXCLUDED.geom,
                                geog = EXCLUDED.geog,
                                reachability_calculated = CASE
                                    WHEN station.h3 != EXCLUDED.h3 THEN false
                                    ELSE station.reachability_calculated
                                    END,
                                file = EXCLUDED.file,
                                h3 = EXCLUDED.h3
                                """
                    insert_result = cur.execute(query)
                    inserted_rows += insert_result.rowcount

            logger.info("Inserted {} rows".format(inserted_rows))
            logger.info("Updating reachability")
            updated = cur.execute("""UPDATE
                               station s
                           SET reachability_calculated = true
                           WHERE
                               NOT reachability_calculated
                             AND EXISTS (
                               SELECT 1
                               FROM station_reachability_h3
                               WHERE
                                   source_h3 = s.h3 AND distance > 0
                           );""")
            logger.info(
                f"Updated {updated.rowcount} stations where reachability is already calculated"
            )
            logger.info("Deleting removed stations")
            removed = cur.execute(f"DELETE FROM station WHERE file != '{file}'")
            logger.info(f"Deleted {removed.rowcount} stations")
            conn.commit()


def get_evse(row: dict[str | Any, str | Any], evse: str) -> str:
    result = f"""{row[evse]}""" if row["Fuel Type Code"] == "ELEC" else "NULL"
    return result if len(result) > 0 else "0"


def get_station_reachability_h3(station_cell: int) -> list[tuple[int, int, int]]:
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            cur.execute(f"""
                SELECT h3, distance, CASE WHEN distance_inc_ferry THEN distance - 1 ELSE distance END FROM station_reachability_h3 WHERE source_h3 = {station_cell}
                """)
            result = cur.fetchall()
            return [(int(x[0]), int(x[1]), int(x[2])) for x in result]


def record_reachability_h3(
    station_cell: int, data: list[tuple[int, float | int, float | int]]
):
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            data_transformed = map(
                lambda x: (
                    x[0],  # h3 index as bigint
                    int(x[1] / 100),  # distance in 100m segments
                    x[1] != x[2],  # includes ferry
                ),
                data,
            )
            cur.executemany(
                f"""
                          INSERT INTO station_reachability_h3 (source_h3, h3, distance, distance_inc_ferry)
                          VALUES ({station_cell},%s,%s,%s)
                          ON CONFLICT (source_h3, h3)
                          DO UPDATE
                          SET
                              distance = excluded.distance, 
                              distance_inc_ferry = excluded.distance_inc_ferry;
                      """,
                data_transformed,
            )
            cur.close()


def get_reachability(
    km_limit: int,
    dc_min: int,
    l2_min: int,
    l1_min: int,
    include_ferry: bool,
    networks: str,
    source_cell: int | None = None,
):
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur:
            networks_clause = f"AND s.network IN ({networks})" if networks else ""
            ferry_clause = "" if include_ferry else "AND NOT distance_inc_ferry"
            source_clause = (
                f"AND r.source_h3 = {int(source_cell)}"
                if source_cell is not None
                else ""
            )
            # Collapse qualifying stations to one row per h3 cell first, so the (large)
            # reachability table is joined against ~1 row per source cell instead of fanning
            # out once per station.
            cur.execute(f"""
                    WITH src AS (
                        SELECT
                            s.h3,
                            (COUNT(*) FILTER (WHERE s.id >= 0))::int AS cnt
                        FROM station s
                        WHERE (s.dc_count >= {dc_min}
                                AND s.l2_count >= {l2_min}
                                AND s.l1_count >= {l1_min}
                                {networks_clause})
                            OR s.id = -1
                        GROUP BY s.h3
                    )
                    SELECT
                        r.h3 as cell,
                        SUM(src.cnt) as sum,
                        SUM(src.cnt) FILTER (WHERE r.distance = 0) as own_sum,
                        SUM(CASE WHEN r.distance < {km_limit / 2 * 10} THEN src.cnt ELSE 0 END) as sum_return,
                        MIN(r.distance) FILTER (WHERE src.cnt > 0) * 100,
                        MAX(r.distance) FILTER (WHERE src.cnt > 0) * 100
                    FROM station_reachability_h3 r
                    INNER JOIN src ON src.h3 = r.source_h3
                    WHERE
                        r.distance <= {km_limit * 10}
                        {source_clause}
                        {ferry_clause}
                    GROUP BY r.h3;
                """)
            result = cur.fetchall()
            return result


class StationWeights(NamedTuple):
    station_id: int
    polygon_bin_id: int
    weight: float


class Point(NamedTuple):
    lat: float
    lon: float


class PolygonBin(NamedTuple):
    id: int
    geom: List[Point]


class Station(NamedTuple):
    station_id: int
    geom: Point


def get_and_process_hex(
    worker_id: int,
    num_workers: int,
    weighter: Callable[[PolygonBin], List[StationWeights]],
    batch_size: int = 10,
):
    assert worker_id < num_workers
    params = config()
    with psycopg.connect(**params) as conn:
        with conn.cursor() as cur_hex:
            cur_hex.execute("GET HEXAGONS")
            hexagons = cur_hex.fetchmany(batch_size)
            while hexagons:
                weights = []
                hexagons = cur_hex.fetchmany(batch_size)


def run_readonly_query(query: str) -> list[dict]:
    """Run a freeform query in a read-only transaction; must return 'h3' and 'weight' columns."""
    params = config()
    with psycopg.connect(**params) as conn:
        conn.readonly = True
        with conn.cursor() as cur:
            cur.execute(query)
            cols = [d[0] for d in cur.description or []]
            if "h3" not in cols or "weight" not in cols:
                raise ValueError("query must return 'h3' and 'weight' columns")
            h3_i, w_i = cols.index("h3"), cols.index("weight")
            result = []
            for row in cur.fetchall():
                cell = row[h3_i]
                if isinstance(cell, int):
                    cell = h3.int_to_str(cell)
                result.append({"h3": cell, "weight": float(row[w_i])})
            return result
