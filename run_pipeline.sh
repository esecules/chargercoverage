#!/usr/bin/env bash
# Starts the data pipeline with Pyroscope profiling enabled.
# Override via env: PYROSCOPE_SERVER_ADDRESS, PYROSCOPE_APPLICATION_NAME
set -euo pipefail
cd "$(dirname "$0")"

backup_dir="${BACKUP_DIR:-backups}"
mkdir -p "$backup_dir"

# shellcheck disable=SC1090
source "$SECRET_ENV_FILE"

last_updated=$(curl -s "https://developer.nlr.gov/api/alt-fuel-stations/v1/last-updated?api_key=$NLR_TOKEN&format=json" | jq --raw-output .last_updated)
last_updated=$(date --date="$last_updated" +"%Y-%m-%d_%H-%M-%S")
station_filename="ev-stations-$last_updated.csv"

#############################
# Get Latest Station Data
#############################
echo "download station data"
export STATIONS_FILENAME="$backup_dir/$station_filename"
if [[ -f "$STATIONS_FILENAME" ]]; then
  echo "$station_filename exists not downloading"
else
  echo "Downloading $station_filename to $backup_dir"
  wget -c --tries=5 --timeout=30 --waitretry=5 -O "$STATIONS_FILENAME" -o "$STATIONS_FILENAME.log" "https://developer.nlr.gov/api/alt-fuel-stations/v1.csv?api_key=$NLR_TOKEN&fuel_type=ELEC&status=E&country=all"
fi

pg_dump --version
pg_restore --version

export PYROSCOPE_SERVER_ADDRESS="${PYROSCOPE_SERVER_ADDRESS:-http://localhost:9999}"
export PYROSCOPE_APPLICATION_NAME="${PYROSCOPE_APPLICATION_NAME:-chargercoverage.data_pipeline}"

: "${SECRET_ENV_FILE:?Set SECRET_ENV_FILE to the path to the file containing necessary secrets}"

##############################
## Production data
##############################
#export PGHOST="${PROD_POSTGRES_HOST:-localhost}"
#export PGPORT="${PROD_POSTGRES_PORT:-5432}"
#export PGDATABASE="${PROD_POSTGRES_DBNAME:-postgres}"
#export PGUSER="${PROD_POSTGRES_USER:-postgres}"
#export PGPASSWORD="${PROD_POSTGRES_PASSWORD:-password}"
#
#station_count="$(wc -l "$STATIONS_FILENAME" | awk '{ print $1 }')"
#loaded_count=$(psql -X --set=ON_ERROR_STOP=1 --tuples-only --no-align \
#    --set=station_file="$STATIONS_FILENAME" --dbname "$PGDATABASE" <<'EOF'
#SELECT COUNT(*) FROM station WHERE file = :'station_file';
#EOF
#)
#
#
#if [[ "$station_count" == "0" ]]; then
#  echo "Did not count any rows in $STATIONS_FILENAME"
#  wc -l "$STATIONS_FILENAME"
#  exit 1;
#fi
#
#if [[ "$loaded_count" == "$station_count" ]]; then
#  echo "$STATIONS_FILENAME already loaded ($station_count stations); exiting early"
#  exit 0
#else
#  echo "$STATIONS_FILENAME loaded $loaded_count of $station_count stations. Begin loading rest."
#fi
#rm "$backup_dir/prod.dump" || echo "no prod.dump to remove";
#pg_dump --format=custom --data-only --file="$backup_dir/prod.dump" \
#    --dbname "$PGDATABASE" -t station -t station_reachability_h3
#

#############################
# Run Python Data Loader
#############################
pip install .
# --with adds pyroscope-io without editing pyproject.toml
uv run --with pyroscope-io python - <<'EOF'
import os
import runpy

import pyroscope

pyroscope.configure(
    application_name=os.environ["PYROSCOPE_APPLICATION_NAME"],
    server_address=os.environ["PYROSCOPE_SERVER_ADDRESS"],
    tags={"component": "data_pipeline"},
    oncpu=False,  # wall-clock sampling: includes time blocked on I/O
    gil_only=False,  # include threads that released the GIL (pool threads in I/O)
)
runpy.run_module("chargercoverage.data_pipeline", run_name="__main__", alter_sys=True)
EOF
##############################
## Local DB
##############################
export PGHOST="${POSTGRESQL_ADDON_HOST:-localhost}"
export PGPORT="${POSTGRESQL_ADDON_PORT:-5432}"
export PGDATABASE="${POSTGRESQL_ADDON_DB:-postgres}"
export PGUSER="${POSTGRESQL_ADDON_USER:-postgres}"
export PGPASSWORD="${POSTGRESQL_ADDON_PASSWORD:-password}"

rm $backup_dir/local.dump || echo "No local.dump to remove"
pg_dump --format=custom --data-only -t station -t station_reachability_h3 --file="$backup_dir/local.dump" --dbname "$PGDATABASE"

#############################
# Prod DB
#############################
export PGHOST="${PROD_POSTGRES_HOST:-localhost}"
export PGPORT="${PROD_POSTGRES_PORT:-5432}"
export PGDATABASE="${PROD_POSTGRES_DBNAME:-postgres}"
export PGUSER="${PROD_POSTGRES_USER:-postgres}"
export PGPASSWORD="${PROD_POSTGRES_PASSWORD:-password}"
echo "truncate prod database"
psql -X --set=ON_ERROR_STOP=1 --dbname "$PGDATABASE" \
    --command 'TRUNCATE TABLE station, station_reachability_h3;'
echo "pg_restore prod database"
pg_restore --exit-on-error --data-only --no-owner --no-acl \
    --dbname "$PGDATABASE" "$backup_dir/local.dump"

echo "all done"
