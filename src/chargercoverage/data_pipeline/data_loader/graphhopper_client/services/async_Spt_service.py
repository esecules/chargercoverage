from typing import *

import httpx

from ..api_config import APIConfig, HTTPException
from ..models import *


async def getSPT(
    api_config_override: Optional[APIConfig] = None,
    *,
    point: str,
    profile: Optional[str] = None,
    reverse_flow: Optional[bool] = None,
    columns: Optional[str] = None,
    time_limit: Optional[int] = None,
    distance_limit: Optional[int] = None,
) -> None:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/spt"
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params: Dict[str, Any] = {
        "point": point,
        "profile": profile,
        "reverse_flow": reverse_flow,
        "columns": columns,
        "time_limit": time_limit,
        "distance_limit": distance_limit,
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
            f"getSPT failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return None
