#!/usr/bin/env bash
# Starts the data pipeline with Pyroscope profiling enabled.
# Override via env: PYROSCOPE_SERVER_ADDRESS, PYROSCOPE_APPLICATION_NAME
set -euo pipefail
cd "$(dirname "$0")"

export PYROSCOPE_SERVER_ADDRESS="${PYROSCOPE_SERVER_ADDRESS:-http://localhost:9999}"
export PYROSCOPE_APPLICATION_NAME="${PYROSCOPE_APPLICATION_NAME:-chargercoverage.data_pipeline}"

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
