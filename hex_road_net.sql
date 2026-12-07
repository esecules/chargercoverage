DELETE FROM station_reachability_h3 WHERE source_h3 = 0;
create index IF NOT EXISTS planet_osm_line_road_net_idx
    on osm.planet_osm_line (highway, route)
    where highway is not null and route is not null;
INSERT INTO station_reachability_h3(source_h3, h3, distance, distance_inc_ferry)
WITH cells AS (
    SELECT DISTINCT cc.cell AS h3,
           h3_cell_to_boundary_geometry(cc.cell::h3index) AS geom
    FROM h3_country_cells cc
    WHERE cc.country_code IN ('US', 'CA')
      AND cc.resolution = 5
)
SELECT 0,
       k.h3,
       0,
       NOT EXISTS (
            SELECT 1
            FROM osm.planet_osm_line l
            WHERE
                (l.route != 'ferry' OR l.route IS NULL)  AND
                l.way && k.geom AND
                ST_Intersects(l.way, k.geom)
            )
FROM cells k
WHERE EXISTS (
    SELECT 1
    FROM osm.planet_osm_line l
    WHERE (
            (l.highway IS NOT NULL AND l.highway NOT IN ('footway','construction','cycleway','path','steps')) OR
            (l.route = 'ferry' and NOT (motorcar = 'no'))
        ) AND
          l.way && k.geom AND
          ST_Intersects(l.way, k.geom)
) ON CONFLICT DO NOTHING;
