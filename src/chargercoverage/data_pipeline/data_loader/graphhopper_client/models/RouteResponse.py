from typing import *

from pydantic import BaseModel, Field

from .ResponseInfo import ResponseInfo
from .RouteResponsePath import RouteResponsePath


class RouteResponse(BaseModel):
    """
    RouteResponse model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    paths: Optional[List[Optional[RouteResponsePath]]] = Field(
        validation_alias="paths", default=None
    )

    info: Optional[ResponseInfo] = Field(validation_alias="info", default=None)
