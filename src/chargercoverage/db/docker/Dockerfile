FROM postgres:18

COPY --from=ghcr.io/pglayers/pgx-postgis:18 / /extensions/postgis/
COPY --from=ghcr.io/pglayers/pgx-h3_pg:18 / /extensions/h3_pg/
COPY --from=ghcr.io/pglayers/pgx-pg_wait_sampling:18 / /extensions/pg_wait_sampling/

RUN echo "extension_control_path = '/extensions/postgis/share:/extensions/h3_pg/share:/extensions/pg_wait_sampling/share:\$system'" >> /usr/share/postgresql/postgresql.conf.sample \
 && echo "dynamic_library_path = '/extensions/postgis/lib:/extensions/h3_pg/lib:/extensions/pg_wait_sampling/lib:\$libdir'" >> /usr/share/postgresql/postgresql.conf.sample
