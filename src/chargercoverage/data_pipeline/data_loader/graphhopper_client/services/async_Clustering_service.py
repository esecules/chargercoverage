from typing import *

import httpx

from ..api_config import APIConfig, HTTPException
from ..models import *


async def solveClusteringProblem(
    api_config_override: Optional[APIConfig] = None, *, data: ClusterRequest
) -> ClusterResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/cluster"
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
            f"solveClusteringProblem failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return ClusterResponse(**body) if body is not None else ClusterResponse()


async def asyncClusteringProblem(
    api_config_override: Optional[APIConfig] = None, *, data: ClusterRequest
) -> JobId:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/cluster/calculate"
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
            f"asyncClusteringProblem failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return JobId(**body) if body is not None else JobId()


async def getClusterSolution(
    api_config_override: Optional[APIConfig] = None, *, jobId: str
) -> ClusterResponse:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/cluster/solution/{jobId}"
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
            f"getClusterSolution failed with status code: {response.status_code}",
        )
    else:
        body = None if 200 == 204 else response.json()

    return ClusterResponse(**body) if body is not None else ClusterResponse()
