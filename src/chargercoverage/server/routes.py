import logging
import os
from pathlib import Path

import h3
from jinja2 import TemplateNotFound
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.background import BackgroundTask
from starlette.exceptions import HTTPException
from starlette.responses import FileResponse, JSONResponse, PlainTextResponse
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles
from starlette.templating import Jinja2Templates

from chargercoverage import db
from chargercoverage.data_pipeline.data_loader.graphhopper_client import (
    api_config as graphhopper_config,
)
from chargercoverage.data_pipeline.data_loader.graphhopper_client.services import (
    Spt_service,
)

DEBUG_ENDPOINTS_ENABLED = os.environ.get(
    "CHARGERCOVERAGE_ENABLE_DEBUG", "false"
).lower() in ("true", "1")

CACHE_HEADERS = (
    {"Cache-Control": "no-store"}
    if DEBUG_ENDPOINTS_ENABLED
    else {"Cache-Control": "max-age=60, public"}
)


def reachability_request_handler(request: Request):
    station_cell = request.path_params.get("cell")
    km_limit = request.query_params.get("km_limit")
    if km_limit is None:
        return PlainTextResponse("km_limit parameter is required", status_code=400)
    dc_min = request.query_params.get("dc_min", "0")
    l2_min = request.query_params.get("l2_min", "0")
    l1_min = request.query_params.get("l1_min", "0")
    include_ferry = request.query_params.get("include_ferry", "false").lower() in (
        "true",
        "1",
    )
    networks = request.query_params.get("networks", "")
    if networks:
        networks = networks.split(",")
    else:
        networks = []
    networks_quoted = ",".join([f"'{network}'" for network in networks])
    if station_cell is not None:
        return _compute_reachability(
            dc_min,
            include_ferry,
            km_limit,
            l1_min,
            l2_min,
            networks_quoted,
            h3.str_to_int(station_cell),
        )
    return _compute_reachability(
        dc_min, include_ferry, km_limit, l1_min, l2_min, networks_quoted
    )


def _compute_reachability(
    dc_min: str,
    include_ferry: bool,
    km_limit: str,
    l1_min: str,
    l2_min: str,
    networks: str,
    source_cell: int | None = None,
) -> JSONResponse:
    data = db.get_reachability(
        int(km_limit),
        int(dc_min),
        int(l2_min),
        int(l1_min),
        include_ferry,
        networks,
        source_cell,
    )
    json_data = [
        {
            "cell": h3.int_to_str(row[0]),
            "sum": row[1],
            "own_sum": row[2],
            "sum_return": row[3],
            "min": row[4],
            "max": row[5],
        }
        for row in data
    ]
    return JSONResponse(json_data, headers=CACHE_HEADERS)


def stations_for_cell_request_handler(request: Request):
    cell: str = request.path_params["cell"]
    km_limit = request.query_params.get("km_limit")
    if km_limit is None:
        return PlainTextResponse("km_limit parameter is required", status_code=400)
    dc_min = request.query_params.get("dc_min", "0")
    l2_min = request.query_params.get("l2_min", "0")
    l1_min = request.query_params.get("l1_min", "0")
    include_ferry = request.query_params.get("include_ferry", "false").lower() in (
        "true",
        "1",
    )
    networks = request.query_params.get("networks", "")
    if networks:
        networks = networks.split(",")
    else:
        networks = []
    networks_quoted = ",".join([f"'{network}'" for network in networks])
    return _compute_stations_for_cell(
        cell, dc_min, include_ferry, km_limit, l1_min, l2_min, networks_quoted
    )


def _compute_stations_for_cell(
    cell: str,
    dc_min: str,
    include_ferry: bool,
    km_limit: str,
    l1_min: str,
    l2_min: str,
    networks: str,
) -> JSONResponse:
    stations = db.get_stations_reaching_cell(
        h3.str_to_int(cell),
        int(km_limit),
        int(dc_min),
        int(l2_min),
        int(l1_min),
        include_ferry,
        networks,
    )
    json_data = [
        {"count": s[0], "station_cell": h3.int_to_str(s[1]), "min": s[2]}
        for s in stations
    ]
    return JSONResponse(json_data, headers=CACHE_HEADERS)


def station_networks_request_handler(request: Request) -> JSONResponse:
    return _compute_station_networks()


def _compute_station_networks() -> JSONResponse:
    networks = db.get_station_networks()
    json_data = [{"network": n[0], "count": n[1]} for n in networks]
    return JSONResponse(json_data, headers=CACHE_HEADERS)


async def debug_query_request_handler(request: Request):
    body = await request.json()
    query = body.get("query", "") if isinstance(body, dict) else ""
    try:
        rows = db.run_readonly_query(query)
    except Exception as e:
        return PlainTextResponse(str(e), status_code=400)
    return JSONResponse(rows)


def spt_request_handler(request: Request):
    point = request.query_params.get("point")
    distance_limit = request.query_params.get("distance_limit")
    if point is None or distance_limit is None:
        return PlainTextResponse(
            "point and distance_limit parameters are required", status_code=400
        )
    try:
        lat, lng = (float(x) for x in point.split(","))
        distance_limit_m = int(float(distance_limit))
    except ValueError:
        return PlainTextResponse("invalid point or distance_limit", status_code=400)
    api_override = graphhopper_config.APIConfig()
    host = os.environ.get("GRAPHHOPPER_HOST", "localhost")
    port = os.environ.get("GRAPHHOPPER_PORT", "8989")
    api_override.base_path = f"http://{host}:{port}/"
    api_override.timeout = 600.0
    try:
        tmp_path = Spt_service.getSPTToFile(
            api_override,
            point=f"{lat},{lng}",
            profile="carnoferrynoservice",
            distance_limit=distance_limit_m,
            columns=",".join(["longitude", "latitude", "distance"]),
        )
    except Exception as e:
        print(f"Error in getSPT: {e}")
        return PlainTextResponse(str(e), status_code=502)
    return FileResponse(
        tmp_path,
        media_type="text/csv",
        headers=CACHE_HEADERS,
        background=BackgroundTask(os.unlink, tmp_path),
    )


_templates = Jinja2Templates("ui/dist")


def _render_template(request: Request, name: str, context: dict, **kwargs):
    templates = (
        getattr(request.app.state, "templates", _templates)
        if "app" in request.scope
        else _templates
    )
    try:
        return templates.TemplateResponse(request, name, context, **kwargs)
    except TemplateNotFound:
        raise HTTPException(status_code=404)


def _network_template(request: Request, name: str):
    networks = request.path_params.get("network") or request.query_params.get(
        "networks", ""
    )
    network = networks if networks and "," not in networks else None
    network_info: str | None = (
        db.get_network_info(network).describe() if network is not None else None
    )
    logging.info(f"network_info: {network_info}")
    return _render_template(
        request, name, {"network": network, "network_info": network_info}
    )


def reachability_template_request_handler(request: Request):
    return _network_template(request, "reachability.html")


def closest_template_request_handler(request: Request):
    return _network_template(request, "closest.html")


def sitemap_template_request_handler(request: Request):
    networks = [row[0] for row in db.get_station_networks()]
    return _render_template(
        request, "sitemap.xml", {"networks": networks}, media_type="application/xml"
    )


def index_template_request_handler(request: Request):
    networks = [row[0] for row in db.get_station_networks()]
    networks = sorted(networks)
    return _render_template(request, "index.html", {"networks": networks})


class NextStaticFiles(StaticFiles):
    async def get_response(self, path, scope):
        try:
            response = await super().get_response(path, scope)
            if response.status_code != 404:
                return response
        except HTTPException as exc:
            if exc.status_code != 404:
                raise

        parts = Path(path).parts
        if not parts or ".." in parts or parts[0] == "_next" or Path(path).suffix:
            raise HTTPException(status_code=404)

        try:
            response = await super().get_response(f"{path.rstrip('/')}.html", scope)
            if response.status_code != 404:
                return response
        except HTTPException as exc:
            if exc.status_code != 404:
                raise
        return await super().get_response("index.html", scope)


def create_app(export_dir=None):
    export_dir = Path(export_dir) if export_dir is not None else Path("ui/out")
    has_export = (export_dir / "index.html").is_file()

    api_routes = [
        *(
            [
                Route(
                    "/data/api/v1/debug/query",
                    debug_query_request_handler,
                    methods=["POST"],
                ),
                Route("/data/api/v1/spt", spt_request_handler),
            ]
            if DEBUG_ENDPOINTS_ENABLED
            else []
        ),
        Route("/data/api/v1/reachability", reachability_request_handler),
        Route("/data/api/v1/cell/{cell}/stations", stations_for_cell_request_handler),
        Route("/data/api/v1/station/networks", station_networks_request_handler),
        Route("/data/api/v1/station/{cell}/reachability", reachability_request_handler),
    ]
    page_routes = [
        Route(
            "/network/{network:path}/reachability.html",
            reachability_template_request_handler,
        ),
        Route("/reachability.html", reachability_template_request_handler),
        Route("/network/{network:path}/closest.html", closest_template_request_handler),
        Route("/closest.html", closest_template_request_handler),
        Route("/sitemap.xml", sitemap_template_request_handler),
        Route("/index.html", index_template_request_handler),
        Route("/", index_template_request_handler),
    ]
    app = Starlette(
        routes=[
            *api_routes,
            Mount("/data/api", app=Starlette(), name="unknown-api"),
            Mount("/api", app=Starlette(), name="unknown-root-api"),
            *page_routes,
            *(
                [
                    Mount(
                        "/static",
                        app=StaticFiles(directory=export_dir),
                        name="export-static",
                    )
                ]
                if has_export
                else []
            ),
            Mount(
                "/",
                app=(
                    NextStaticFiles(directory=export_dir, html=True)
                    if has_export
                    else StaticFiles(directory="ui/dist", html=True, check_dir=False)
                ),
                name="dist",
            ),
        ]
    )
    if has_export:
        app.state.templates = Jinja2Templates(directory=export_dir)
    return app


app = create_app()
