import pytest
from starlette.testclient import TestClient

from chargercoverage.server import routes


@pytest.fixture
def client(tmp_path, monkeypatch):
    (tmp_path / "index.html").write_text("export index")
    (tmp_path / "404.html").write_text("not found")
    (tmp_path / "closest.html").write_text("export closest")
    (tmp_path / "reachability.html").write_text("export reachability")
    (tmp_path / "about.html").write_text("export about")
    (tmp_path / "nested").mkdir()
    (tmp_path / "nested" / "index.html").write_text("nested index")
    (tmp_path / "_next" / "static").mkdir(parents=True)
    (tmp_path / "_next" / "static" / "app.js").write_text("export asset")
    monkeypatch.setattr(routes.db, "get_station_networks", lambda: [("Tesla", 2)])
    with TestClient(routes.create_app(tmp_path)) as client:
        yield client


@pytest.mark.parametrize(
    ("path", "expected"),
    [
        ("/", "export index"),
        ("/closest.html", "export closest"),
        ("/about", "export about"),
        ("/nested/", "nested index"),
        ("/some/client/route", "export index"),
        ("/_next/static/app.js", "export asset"),
        ("/static/_next/static/app.js", "export asset"),
        ("/static/about.html", "export about"),
    ],
)
def test_export_routes(client, path, expected):
    response = client.get(path)
    assert response.status_code == 200
    assert response.text == expected


@pytest.mark.postgres
@pytest.mark.parametrize("page", ["reachability", "closest"])
@pytest.mark.parametrize("network", ["Tesla", "A%20%26%20B"])
def test_legacy_network_routes_serve_export_without_redirect(client, page, network):
    path = f"/network/{network}/{page}.html?example=1"
    response = client.get(path, follow_redirects=False)
    assert response.status_code == 200
    assert response.text == f"export {page}"
    assert str(response.url).endswith(path)
    assert client.head(path, follow_redirects=False).status_code == 200


@pytest.mark.postgres
def test_export_templates_are_rendered_for_dynamic_routes(tmp_path, monkeypatch):
    (tmp_path / "index.html").write_text(
        "{% for network in networks %}{{ network }} {% endfor %}"
    )
    (tmp_path / "sitemap.xml").write_text(
        "{% for network in networks %}{{ network }} {% endfor %}"
    )
    for page in ("closest", "reachability"):
        (tmp_path / f"{page}.html").write_text("<title>{{ network or 'All' }}</title>")
    monkeypatch.setattr(routes.db, "get_station_networks", lambda: [("Tesla", 2)])
    with TestClient(routes.create_app(tmp_path)) as client:
        for page in ("closest", "reachability"):
            assert (
                client.get(f"/network/Tesla/{page}.html").text == "<title>Tesla</title>"
            )
            assert (
                client.get(f"/network/A%2FB/{page}.html").text == "<title>A/B</title>"
            )
            assert (
                client.get(f"/{page}.html?networks=ChargePoint").text
                == "<title>ChargePoint</title>"
            )
            assert client.get(f"/{page}.html?networks=A,B").text == "<title>All</title>"
            assert (
                client.get(f"/{page}.html?networks=%3Cscript%3E").text
                == "<title>&lt;script&gt;</title>"
            )
        assert client.get("/").text == "Tesla "
        assert client.get("/sitemap.xml").text == "Tesla "
        assert (
            client.get("/sitemap.xml")
            .headers["content-type"]
            .startswith("application/xml")
        )


@pytest.mark.postgres
def test_legacy_network_route_with_missing_export_returns_404(tmp_path):
    (tmp_path / "index.html").write_text("export index")
    with TestClient(routes.create_app(tmp_path)) as client:
        assert client.get("/network/Tesla/closest.html").status_code == 404


@pytest.mark.parametrize(
    "path",
    [
        "/_next/static/missing.js",
        "/_next/missing",
        "/missing.png",
        "/data/api/v1/missing",
        "/api/missing",
        "/static/_next/static/missing.js",
        "/static/missing",
    ],
)
def test_missing_assets_and_api_do_not_fall_back(client, path):
    assert client.get(path).status_code == 404


def test_api_routes_take_precedence(client):
    response = client.get("/data/api/v1/station/networks")
    assert response.json() == [{"network": "Tesla", "count": 2}]
    assert client.get("/data/api/v1/reachability").status_code == 400


def test_non_get_requests_do_not_fall_back(client):
    assert client.post("/client/route").status_code == 405


def test_legacy_routes_used_without_export(tmp_path, source_templates, monkeypatch):
    monkeypatch.setattr(routes.db, "get_station_networks", lambda: [])
    with TestClient(routes.create_app(tmp_path)) as client:
        response = client.get("/")
        assert response.status_code == 200
        assert "Can you go there in an EV?" in response.text
