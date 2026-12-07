from typing import *

from pydantic import BaseModel, Field


class GeocodingPoint(BaseModel):
    """
    GeocodingPoint model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    lat: Optional[float] = Field(validation_alias="lat", default=None)

    lng: Optional[float] = Field(validation_alias="lng", default=None)
