from pathlib import Path

import pytest
from starlette.templating import Jinja2Templates

from chargercoverage.db.model import EvseLevelCount, NetworkInfo
from chargercoverage.server import routes


@pytest.fixture
def source_templates(monkeypatch):
    export = Path(__file__).resolve().parents[3] / "ui" / "out"
    if not (export / "closest.html").is_file():
        pytest.fail("Next.js export missing; run 'npm run build' in ui first")
    monkeypatch.setattr(routes, "_templates", Jinja2Templates(directory=export))
    monkeypatch.setattr(
        routes.db,
        "get_network_info",
        lambda network: NetworkInfo(network, [], EvseLevelCount(0, 0, 0), []),
    )
