from typing import *

from pydantic import BaseModel, Field


class FeatureCollection(BaseModel):
    """
    FeatureCollection model
        A GeoJSON FeatureCollection. For `bounds` the `type` is optional and every feature must be a Polygon.
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    type: Optional[str] = Field(validation_alias="type", default=None)

    features: Optional[List[Dict[str, Any]]] = Field(
        validation_alias="features", default=None
    )
