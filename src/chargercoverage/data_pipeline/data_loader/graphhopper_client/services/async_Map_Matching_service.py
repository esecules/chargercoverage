from typing import *

import httpx

from ..api_config import APIConfig, HTTPException
from ..models import *


async def postGPX(
    api_config_override: Optional[APIConfig] = None,
    *,
    gps_accuracy: Optional[int] = None,
    profile: VehicleProfileId = None,
    locale: Optional[str] = None,
    elevation: Optional[bool] = None,
    details: Optional[List[str]] = None,
    instructions: Optional[bool] = None,
    calc_points: Optional[bool] = None,
    points_encoded: Optional[bool] = None,
) -> RouteResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/match"
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params: Dict[str, Any] = {
        "gps_accuracy": gps_accuracy,
        "profile": profile,
        "locale": locale,
        "elevation": elevation,
        "details": details,
        "instructions": instructions,
        "calc_points": calc_points,
        "points_encoded": points_encoded,
    }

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
        )

    if response.status_code != 200:
        raise HTTPException(
            response.status_code,
            f"postGPX failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return RouteResponse(**body) if body is not None else RouteResponse()
