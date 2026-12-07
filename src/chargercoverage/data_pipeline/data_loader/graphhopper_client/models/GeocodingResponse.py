from typing import *

from pydantic import BaseModel, Field

from .GeocodingLocation import GeocodingLocation


class GeocodingResponse(BaseModel):
    """
    GeocodingResponse model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    hits: Optional[List[Optional[GeocodingLocation]]] = Field(
        validation_alias="hits", default=None
    )

    took: Optional[float] = Field(validation_alias="took", default=None)
