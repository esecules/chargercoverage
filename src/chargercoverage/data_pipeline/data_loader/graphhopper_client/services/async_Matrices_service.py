from typing import *

import httpx

from ..api_config import APIConfig, HTTPException
from ..models import *


async def getMatrix(
    api_config_override: Optional[APIConfig] = None,
    *,
    profile: VehicleProfileId = None,
    point: Optional[List[str]] = None,
    from_point: Optional[List[str]] = None,
    to_point: Optional[List[str]] = None,
    point_hint: Optional[List[str]] = None,
    from_point_hint: Optional[List[str]] = None,
    to_point_hint: Optional[List[str]] = None,
    snap_prevention: Optional[List[str]] = None,
    curbside: Optional[List[str]] = None,
    from_curbside: Optional[List[str]] = None,
    to_curbside: Optional[List[str]] = None,
    out_array: Optional[List[str]] = None,
    fail_fast: Optional[bool] = None,
) -> MatrixResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/matrix"
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params: Dict[str, Any] = {
        "profile": profile,
        "point": point,
        "from_point": from_point,
        "to_point": to_point,
        "point_hint": point_hint,
        "from_point_hint": from_point_hint,
        "to_point_hint": to_point_hint,
        "snap_prevention": snap_prevention,
        "curbside": curbside,
        "from_curbside": from_curbside,
        "to_curbside": to_curbside,
        "out_array": out_array,
        "fail_fast": fail_fast,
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
            f"getMatrix failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return MatrixResponse(**body) if body is not None else MatrixResponse()


async def postMatrix(
    api_config_override: Optional[APIConfig] = None, *, data: MatrixRequest
) -> MatrixResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/matrix"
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
            f"postMatrix failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return MatrixResponse(**body) if body is not None else MatrixResponse()


async def calculateMatrix(
    api_config_override: Optional[APIConfig] = None, *, data: MatrixRequest
) -> JobId:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/matrix/calculate"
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
            f"calculateMatrix failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return JobId(**body) if body is not None else JobId()


async def getMatrixSolution(
    api_config_override: Optional[APIConfig] = None, *, jobId: str
) -> Any:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/matrix/solution/{jobId}"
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
            "get",
            httpx.URL(path),
            headers=headers,
            params=query_params,
        )

    if response.status_code != 200:
        raise HTTPException(
            response.status_code,
            f"getMatrixSolution failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return body
