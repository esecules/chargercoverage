from typing import *

import httpx

from ..api_config import APIConfig, HTTPException
from ..models import *


async def getIsochrone(
    api_config_override: Optional[APIConfig] = None,
    *,
    point: str,
    time_limit: Optional[int] = None,
    distance_limit: Optional[int] = None,
    profile: VehicleProfileId = None,
    buckets: Optional[int] = None,
    reverse_flow: Optional[bool] = None,
) -> IsochroneResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/isochrone"
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params: Dict[str, Any] = {
        "point": point,
        "time_limit": time_limit,
        "distance_limit": distance_limit,
        "profile": profile,
        "buckets": buckets,
        "reverse_flow": reverse_flow,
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
            f"getIsochrone failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return IsochroneResponse(**body) if body is not None else IsochroneResponse()
