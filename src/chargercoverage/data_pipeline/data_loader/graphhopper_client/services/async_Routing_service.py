from typing import *

import httpx

from ..api_config import APIConfig, HTTPException
from ..models import *


async def getRoute(
    api_config_override: Optional[APIConfig] = None,
    *,
    point: List[str],
    profile: VehicleProfileId = None,
    point_hint: Optional[List[str]] = None,
    snap_prevention: Optional[List[str]] = None,
    curbside: Optional[List[str]] = None,
    locale: Optional[str] = None,
    elevation: Optional[bool] = None,
    details: Optional[List[str]] = None,
    optimize: Optional[str] = None,
    instructions: Optional[bool] = None,
    calc_points: Optional[bool] = None,
    debug: Optional[bool] = None,
    points_encoded: Optional[bool] = None,
    chdisable: Optional[bool] = None,
    heading: Optional[List[int]] = None,
    heading_penalty: Optional[int] = None,
    pass_through: Optional[bool] = None,
    algorithm: Optional[str] = None,
    round_tripdistance: Optional[int] = None,
    round_tripseed: Optional[int] = None,
    alternative_routemax_paths: Optional[int] = None,
    alternative_routemax_weight_factor: Optional[float] = None,
    alternative_routemax_share_factor: Optional[float] = None,
) -> RouteResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/route"
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params: Dict[str, Any] = {
        "profile": profile,
        "point": point,
        "point_hint": point_hint,
        "snap_prevention": snap_prevention,
        "curbside": curbside,
        "locale": locale,
        "elevation": elevation,
        "details": details,
        "optimize": optimize,
        "instructions": instructions,
        "calc_points": calc_points,
        "debug": debug,
        "points_encoded": points_encoded,
        "ch.disable": chdisable,
        "heading": heading,
        "heading_penalty": heading_penalty,
        "pass_through": pass_through,
        "algorithm": algorithm,
        "round_trip.distance": round_tripdistance,
        "round_trip.seed": round_tripseed,
        "alternative_route.max_paths": alternative_routemax_paths,
        "alternative_route.max_weight_factor": alternative_routemax_weight_factor,
        "alternative_route.max_share_factor": alternative_routemax_share_factor,
    }

    query_params = {
        key: value for (key, value) in query_params.items() if value is not None
    }

    async with httpx.AsyncClient(
        base_url=base_path, verify=api_config.verify
    ) as client:
        response = await client.request(
            "get",
            httpx.URL(path),
            headers=headers,
            params=query_params,
        )

    if response.status_code != 200:
        raise HTTPException(
            response.status_code,
            f"getRoute failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return RouteResponse(**body) if body is not None else RouteResponse()


async def postRoute(
    api_config_override: Optional[APIConfig] = None, *, data: RouteRequest
) -> RouteResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/route"
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params: Dict[str, Any] = {}

    query_params = {
        key: value for (key, value) in query_params.items() if value is not None
    }

    async with httpx.AsyncClient(
        base_url=base_path, verify=api_config.verify
    ) as client:
        response = await client.request(
            "post",
            httpx.URL(path),
            headers=headers,
            params=query_params,
            json=data.dict(),
        )

    if response.status_code != 200:
        raise HTTPException(
            response.status_code,
            f"postRoute failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return RouteResponse(**body) if body is not None else RouteResponse()
