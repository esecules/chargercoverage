# Charger Coverage

https://chargercoverage.com

The Python Starlette server serves the Next.js static export and the existing
`/data/api/v1/*` endpoints from one process. Next.js is needed only to build the
frontend; Node.js is not needed to run the deployed application.

## Data license

The Charger Coverage charging reachability dataset is available under the
[Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Any rights in its individual contents held by Charger Coverage are licensed under
the [Database Contents License (DbCL) 1.0](https://opendatacommons.org/licenses/dbcl/1-0/).
Third-party data remains subject to its own applicable rights and license terms.
The software is licensed separately under the AGPL-3.0; see [LICENSE](LICENSE).

## Build and run

From the project root, with Node.js 22+ and Python 3.12+ installed:

```sh
cd ui
npm ci
npm run build
cd ..
pip install .
python -m chargercoverage.server
```

The server listens on port `8080` by default; set `PORT` to change it. Run it
from the project root so it can find `ui/out`. The API requires a populated
PostgreSQL database, configured with `POSTGRESQL_ADDON_HOST`,
`POSTGRESQL_ADDON_PORT`, `POSTGRESQL_ADDON_DB`, `POSTGRESQL_ADDON_USER`, and
`POSTGRESQL_ADDON_PASSWORD`.

The UI build uses Next.js `output: 'export'` to create `ui/out` (modern Next.js
does not use a separate `next export` command). Static Next assets are served
under `/static/_next/`; public assets such as images remain at `/img/`.
For deployment, build the UI in a Node-enabled build environment and copy the
entire `ui/out` directory into `ui/out` relative to the Python process working
directory. The UI CI workflow uploads this directory as the `static-ui` artifact.

## Configuration and development

### Data pipeline

`./run_pipeline.sh` copies production station and reachability data into the local
database, runs the pipeline, and copies the resulting data back to production.
Both databases must already have compatible schemas, indexes, and constraints.
Each restore truncates and reloads those tables without changing their schema or
using a single transaction. A failure can leave the destination empty or partially
loaded. Stop concurrent writes and take a fresh backup before running it;
production changes made after the dump can be lost.

Install `jq`, `psql`, `pg_dump`, and `pg_restore` compatible with both PostgreSQL
servers. Set `SECRET_ENV_FILE` to a file containing `NLR_TOKEN` and the production
connection settings (`PROD_POSTGRES_HOST`, `PROD_POSTGRES_PORT`,
`PROD_POSTGRES_DBNAME`, `PROD_POSTGRES_USER`, and `PROD_POSTGRES_PASSWORD`).
The local connection uses the `POSTGRESQL_ADDON_*` variables above. Connection
settings default to `localhost:5432`, database and user `postgres`, and password
`password`. Keep credentials out of version control. The script stops on errors
and only writes to production after the pipeline and local dump succeed.

Client-side variables must use the `NEXT_PUBLIC_` prefix and are embedded at
build time, so never put secrets in them. `NEXT_PUBLIC_FARO_URL` enables Faro
telemetry; `NEXT_PUBLIC_ENABLE_DEBUG=true` includes the debug UI. Alternatively,
`CHARGERCOVERAGE_ENABLE_DEBUG=true` enables it at build time and must also be
set on the Python server to enable the debug API endpoints.

For frontend development, run the Python server with `PORT=3001` and run
`npm run dev` in `ui`. See `ui/README.md` for static routing details and known
limitations. Place search uses the public Photon API and OpenStreetMap data.

Python formatting uses Black 26.10.1: run `black src` to format or
`black --check src` to check. Generated GraphHopper client files are excluded.
For UI formatting commands, see `ui/README.md`.