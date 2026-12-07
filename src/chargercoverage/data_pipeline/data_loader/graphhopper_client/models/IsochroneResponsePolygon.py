from typing import *

from pydantic import BaseModel, Field

from .Polygon import Polygon


class IsochroneResponsePolygon(BaseModel):
    """
    IsochroneResponsePolygon model
        A found path
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    properties: Optional[Dict[str, Any]] = Field(
        validation_alias="properties", default=None
    )

    type: Optional[str] = Field(validation_alias="type", default=None)

    geometry: Optional[Polygon] = Field(validation_alias="geometry", default=None)
