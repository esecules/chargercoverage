import datetime
import logging
import math
import os
import time
import traceback
from logging import INFO
from multiprocessing import Pool
from typing import Iterator, Any

import h3

from chargercoverage.data_pipeline.data_loader.graphhopper_client.models.CustomModel import (
    CustomModel,
)

import chargercoverage.data_pipeline.data_loader.graphhopper_client.api_config as graphhopper_config
import chargercoverage.data_pipeline.data_loader.graphhopper_client.services.Isochrones_service as IsochronesService
from chargercoverage import db
from chargercoverage.data_pipeline.data_loader.graphhopper_client import (
    Polygon,
    RouteResponse,
    RouteRequest,
)
from chargercoverage.data_pipeline.data_loader.graphhopper_client.services import (
    Routing_service,
    Spt_service,
)

logging.getLogger("httpx").setLevel(logging.WARNING)


class RelativeSeconds(logging.Formatter):
    def format(self, record):
        record.relativeCreated = record.relativeCreated // 1000
        return super().format(record)


formatter = RelativeSeconds(
    "%(relativeCreated)ds [%(process)d] %(levelname)s %(message)s"
)

logging.basicConfig(level=INFO)
logging.root.handlers[0].setFormatter(formatter)
logger = logging.getLogger(__name__)


def _init_worker():
    """Pool initializer: start Pyroscope profiling in each worker process."""
    server = os.environ.get("PYROSCOPE_SERVER_ADDRESS")
    if not server:
        return
    try:
        import pyroscope

        pyroscope.configure(
            application_name=os.environ.get(
                "PYROSCOPE_APPLICATION_NAME", "chargercoverage.data_pipeline"
            ),
            server_address=server,
            tags={"component": "data_pipeline", "role": "pool_worker"},
            oncpu=False,
            gil_only=False,
        )
    except Exception as e:
        logger.warning(f"pyroscope not started in worker: {e}")


def load_data():
    # TODO Truncate stations and reachability tables, pull data from prod
    db.insert_stations_afdc()
    stations = db.get_stations()
    if stations:
        # Number of Pool Workers
        n = 8
        # Splitting Chunks and Storing them in List a
        grouped_stations = [[] for _ in range(n)]
        for i in range(len(stations)):
            grouped_stations[i % n].append(stations[i])
        logger.info(
            f"grouped {len(stations)} stations into {len(grouped_stations)} groups ({[len(g) for g in grouped_stations]})"
        )
        if len(grouped_stations) != n and len(grouped_stations) > n:
            logger.error(f"expected {n} groupings, got {len(grouped_stations)}")
            exit(1)
        if n == 1:
            process_stations(grouped_stations[0])
        else:
            with Pool(n, initializer=_init_worker) as pool:
                pool.map(process_stations, grouped_stations)
    db.ensure_road_network()
    logger.info("data loaded")
    # TODO push data to prod


def process_stations(station_groups: list[tuple[list[int], int]]):
    logger.info(f"computing distances for {len(station_groups)} station groups...")
    stations_hit = 0
    total_stations = len(station_groups)
    start_time = time.monotonic()
    report_interval = 10
    for s_group in station_groups:
        stations_hit += 1
        if stations_hit % report_interval == 0:
            elapsed = time.monotonic() - start_time
            remaining = elapsed / report_interval * (total_stations - stations_hit)
            logger.info(
                f"{stations_hit}/{total_stations} ({(stations_hit / float(total_stations) * 100):.2f}%) stations processed, "
                f"estimated time remaining: {datetime.timedelta(seconds=int(remaining))}"
            )
            start_time = time.monotonic()
        try:
            process_station_h3(1000, s_group[1])
        except Exception as e:
            logger.error(
                f"Error processing station group {s_group[0]} for cell {s_group[1]}: {e} {traceback.format_exc()}"
            )
            raise e

    return


def process_station_h3(cutoff_kilometers: float | int, station_cell: int):
    source_coord = ",".join(map(str, h3.cell_to_latlng(h3.int_to_str(station_cell))))
    if not process_h3_point(cutoff_kilometers, source_coord, station_cell):
        alternates = h3.cell_to_children(h3.int_to_str(station_cell))
        for alternate in alternates:
            alternate_coord = ",".join(map(str, h3.cell_to_latlng(alternate)))
            if not alternate_coord == source_coord:
                if process_h3_point(cutoff_kilometers, alternate_coord, station_cell):
                    return


def process_h3_point(
    cutoff_kilometers: float | int, source_coord: str, station_cell: int
):
    visited: set[int] = {station_cell}
    current_reachable: list[tuple[int, int, int]] = db.get_station_reachability_h3(
        station_cell
    )
    visited.update(map(lambda r: r[0], current_reachable))
    ring_reachable: list[tuple[int, float | int, float | int]] = [(station_cell, 0, 0)]
    db.record_reachability_h3(station_cell, ring_reachable)
    ring_reachable.extend(current_reachable)
    spt_reachable = get_spt_reachability(source_coord, cutoff_kilometers, station_cell)
    spt_reachable = [r for r in spt_reachable if r[0] not in visited]
    outer_cells_reached = False
    if spt_reachable:
        outer_cells_reached = True
        db.record_reachability_h3(station_cell, spt_reachable)
        visited.update(r[0] for r in spt_reachable)
        ring_reachable.extend(spt_reachable)
    while True:
        reached_cells: set[int] = set(map(lambda r: r[0], ring_reachable))
        ring = expand_neighbours(reached_cells, visited)
        visited.update(ring)
        ring_reachable = []
        for ring_cell in ring:
            dest_coord = ",".join(map(str, h3.cell_to_latlng(h3.int_to_str(ring_cell))))
            if source_coord != dest_coord:
                try:
                    route: RouteResponse = get_route(source_coord, dest_coord)
                    dist, dist_inc_ferry = get_route_drive_dist(route)
                    if dist <= cutoff_kilometers * 1000:
                        ring_reachable.append((ring_cell, dist, dist_inc_ferry))
                except Exception as e:
                    if "Cannot find point" not in str(
                        e
                    ) and "Connection between locations not found" not in str(e):
                        raise e
                    else:
                        pass
        if not ring_reachable:
            break
        outer_cells_reached = True
        db.record_reachability_h3(station_cell, ring_reachable)
    if outer_cells_reached:
        db.mark_stations_calculated(station_cell)
    return outer_cells_reached


def get_spt_reachability(
    source_coord: str, cutoff_kilometers: float | int, station_cell: int
) -> list[tuple[int, float, float]]:
    api_override = graphhopper_config.APIConfig()
    host = os.environ.get("GRAPHHOPPER_HOST", "localhost")
    port = os.environ.get("GRAPHHOPPER_PORT", "8989")
    api_override.base_path = f"http://{host}:{port}/"
    sums: dict[str, list[float]] = {}
    try:
        lines = Spt_service.getSPTLines(
            api_override,
            point=source_coord,
            profile="carnoferrynoservice",
            columns="longitude,latitude,distance",
            distance_limit=int(cutoff_kilometers * 1000),
        )
        header = next(lines).strip().split(",")
        lon_i, lat_i, dist_i = (
            header.index("longitude"),
            header.index("latitude"),
            header.index("distance"),
        )
        process_spt_csv(dist_i, lat_i, lines, lon_i, sums)
    except Exception as e:
        print(f"get_spt_reachability Error message: {str(e)}")
    result = accumulate_spt_reachability(station_cell, sums)
    return result


def accumulate_spt_reachability(
    station_cell: int, sums: dict[str, list[float | int]]
) -> list[Any]:
    result = []
    for cell_str, (total, count) in sums.items():
        cell = h3.str_to_int(cell_str)
        if cell == station_cell:
            continue
        avg = total / count
        result.append((cell, avg, avg))
    return result


def process_spt_csv(
    dist_i: int,
    lat_i: int,
    lines: Iterator[str],
    lon_i: int,
    sums: dict[str, list[float | int]],
):
    for line in lines:
        parts = line.strip().split(",")
        if len(parts) <= max(lon_i, lat_i, dist_i):
            continue
        cell = h3.latlng_to_cell(float(parts[lat_i]), float(parts[lon_i]), 5)
        acc = sums.setdefault(cell, [0.0, 0])
        acc[0] += float(parts[dist_i])
        acc[1] += 1


def expand_neighbours(cluster: set[int], visited: set[int]) -> set[int]:
    result: set[int] = set()
    for cell in cluster:
        neighbours = set(map(h3.str_to_int, h3.grid_ring(h3.int_to_str(cell), 1)))
        result.update(neighbours)
    return result - visited - cluster


def get_route_drive_dist(route: RouteResponse) -> tuple[float | int, float | int]:
    total_distance: float | int = route.paths[0].distance
    ferry_segments = list(
        filter(lambda e: e[2] == "ferry", route.paths[0].details["road_environment"])
    )
    if ferry_segments:
        distances = route.paths[0].details["distance"]
        ferry_distance = 0
        for f in ferry_segments:
            fs_distance = 0
            for d in distances:
                if d[0] >= f[0] and d[1] <= f[1]:
                    fs_distance += d[2]
            ferry_distance += fs_distance

        return total_distance - ferry_distance, total_distance
    else:
        return total_distance, total_distance


def get_route(source_coord: str, dest_coord: str):
    api_override = graphhopper_config.APIConfig()
    host = os.environ.get("GRAPHHOPPER_HOST", "localhost")
    port = os.environ.get("GRAPHHOPPER_PORT", "8989")
    api_override.base_path = f"http://{host}:{port}/"
    route = Routing_service.getRoute(
        api_override,
        point=[source_coord, dest_coord],
        profile="car",  # type: ignore
        instructions=False,
        details=["road_environment", "distance"],
    )
    return route
