-- auto-generated definition
create table station
(
    id                      integer not null,
    network                 varchar(30),
    fuel_type               varchar(10),
    dc_count                smallint,
    l2_count                smallint,
    l1_count                smallint,
    country                 varchar(2),
    state                   varchar(2),
    access                  text,
    restricted_access       boolean,
    workplace_access        boolean,
    geom                    geometry(Point, 4326),
    geog                    geography(Point, 4326),
    reachability_calculated boolean default false,
    file                    text,
    h3                      bigint,
    open_date               date,
    date_last_confirmed     date
);

create index idx_station_network_charging
    on station (network, dc_count, l2_count, l1_count) include (h3);

-- auto-generated definition
create table station_reachability_h3
(
    h3                 bigint not null,
    distance           smallint,
    distance_inc_ferry boolean default false,
    source_h3          bigint not null
);


create index idx_srh3_src_dist_h3
    on station_reachability_h3 (source_h3, distance) include (h3);

create index station_reachability_h3_h3_index
    on station_reachability_h3 (h3);
