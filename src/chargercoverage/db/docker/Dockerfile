FROM postgres:17

COPY --from=ghcr.io/pglayers/pgx-postgis:17 / /
COPY --from=ghcr.io/pglayers/pgx-h3_pg:17 / /
COPY --from=ghcr.io/pglayers/pgx-pg_wait_sampling:17 / /
