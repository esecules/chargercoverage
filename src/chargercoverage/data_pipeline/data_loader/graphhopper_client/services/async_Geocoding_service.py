from typing import *

import httpx

from ..api_config import APIConfig, HTTPException
from ..models import *


async def getGeocode(
    api_config_override: Optional[APIConfig] = None,
    *,
    q: Optional[str] = None,
    locale: Optional[str] = None,
    limit: Optional[int] = None,
    reverse: Optional[bool] = None,
    debug: Optional[bool] = None,
    point: Optional[str] = None,
    provider: Optional[str] = None,
) -> GeocodingResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/geocode"
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params: Dict[str, Any] = {
        "q": q,
        "locale": locale,
        "limit": limit,
        "reverse": reverse,
        "debug": debug,
        "point": point,
        "provider": provider,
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
            f"getGeocode failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return GeocodingResponse(**body) if body is not None else GeocodingResponse()
