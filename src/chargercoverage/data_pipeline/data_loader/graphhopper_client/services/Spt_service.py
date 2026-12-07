from typing import *

import httpx

from ..api_config import APIConfig, HTTPException
from ..models import *


def getSPT(
    api_config_override: Optional[APIConfig] = None,
    *,
    point: str,
    profile: Optional[str] = None,
    reverse_flow: Optional[bool] = None,
    columns: Optional[str] = None,
    time_limit: Optional[int] = None,
    distance_limit: Optional[int] = None,
) -> str:
    api_config = api_config_override if api_config_override else APIConfig()

    base_path = api_config.base_path
    path = f"/spt"
    headers = {
        "Content-Type": "application/json",
        "Accept": "text/csv, application/json;q=0.9",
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

    with httpx.Client(
        base_url=base_path, verify=api_config.verify, timeout=api_config.timeout
    ) as client:
        response = client.request(
            "get",
            httpx.URL(path),
            headers=headers,
            params=query_params,
        )

    if response.status_code != 200:
        raise HTTPException(
            response.status_code,
            f"getSPT failed with status code: {response.status_code} {response.text}",
        )

    return response.text


def getSPTToFile(
    api_config_override: Optional[APIConfig] = None,
    *,
    point: str,
    profile: Optional[str] = None,
    columns: Optional[str] = None,
    time_limit: Optional[int] = None,
    distance_limit: Optional[int] = None,
) -> str:
    """Stream the SPT CSV response into a temp file and return its path.

    The caller is responsible for deleting the file.
    """
    import os
    import tempfile

    api_config = api_config_override if api_config_override else APIConfig()
    headers = {
        "Accept": "text/csv, application/json;q=0.9",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params = {
        key: value
        for (key, value) in {
            "point": point,
            "profile": profile,
            "columns": columns,
            "time_limit": time_limit,
            "distance_limit": distance_limit,
        }.items()
        if value is not None
    }
    fd, tmp_path = tempfile.mkstemp(prefix="spt_", suffix=".csv")
    try:
        with (
            os.fdopen(fd, "wb") as out,
            httpx.Client(
                base_url=api_config.base_path,
                verify=api_config.verify,
                timeout=api_config.timeout,
            ) as client,
        ):
            with client.stream(
                "GET", httpx.URL("/spt"), headers=headers, params=query_params
            ) as response:
                if response.status_code != 200:
                    response.read()
                    raise HTTPException(
                        response.status_code,
                        f"getSPT failed with status code: {response.status_code} {response.text}",
                    )
                for chunk in response.iter_bytes():
                    out.write(chunk)
    except BaseException:
        os.unlink(tmp_path)
        raise
    return tmp_path


def getSPTLines(
    api_config_override: Optional[APIConfig] = None,
    *,
    point: str,
    profile: Optional[str] = None,
    columns: Optional[str] = None,
    time_limit: Optional[int] = None,
    distance_limit: Optional[int] = None,
) -> Iterator[str]:
    """Stream the SPT CSV response, yielding one line at a time (no temp file).

    The connection stays open until the generator is exhausted or closed.
    """
    api_config = api_config_override if api_config_override else APIConfig()
    headers = {
        "Accept": "text/csv, application/json;q=0.9",
        "Authorization": f"Bearer { api_config.get_access_token() }",
    }
    query_params = {
        key: value
        for (key, value) in {
            "point": point,
            "profile": profile,
            "columns": columns,
            "time_limit": time_limit,
            "distance_limit": distance_limit,
        }.items()
        if value is not None
    }
    with httpx.Client(
        base_url=api_config.base_path,
        verify=api_config.verify,
        timeout=api_config.timeout,
    ) as client:
        with client.stream(
            "GET", httpx.URL("/spt"), headers=headers, params=query_params
        ) as response:
            if response.status_code != 200:
                response.read()
                raise HTTPException(
                    response.status_code,
                    f"getSPT failed with status code: {response.status_code} {response.text}",
                )
            yield from response.iter_lines()
