#!/bin/bash
set -euo pipefail
psql -v ON_ERROR_STOP=1 -v o11y_pw="$DB_O11Y_PASSWORD" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
SQL
# Explain-plan helper for Grafana Database Observability (plans for queries seen by the collector)
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
CREATE SCHEMA IF NOT EXISTS db_o11y;
GRANT USAGE ON SCHEMA db_o11y TO "db-o11y";
CREATE OR REPLACE FUNCTION db_o11y.explain_statement(query text) RETURNS TABLE(query_plan json)
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY EXECUTE 'EXPLAIN (FORMAT JSON) ' || query;
END $$;
GRANT EXECUTE ON FUNCTION db_o11y.explain_statement(text) TO "db-o11y";
SQL
