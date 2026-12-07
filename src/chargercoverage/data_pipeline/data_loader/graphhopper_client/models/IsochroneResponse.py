from typing import *

from pydantic import BaseModel, Field

from .IsochroneResponsePolygon import IsochroneResponsePolygon


class IsochroneResponse(BaseModel):
    """
    IsochroneResponse model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    polygons: Optional[List[Optional[IsochroneResponsePolygon]]] = Field(
        validation_alias="polygons", default=None
    )
