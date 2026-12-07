from typing import *

from pydantic import BaseModel, Field

from .GeocodingPoint import GeocodingPoint


class GeocodingLocation(BaseModel):
    """
    GeocodingLocation model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    point: Optional[GeocodingPoint] = Field(validation_alias="point", default=None)

    osm_id: Optional[int] = Field(validation_alias="osm_id", default=None)

    osm_type: Optional[str] = Field(validation_alias="osm_type", default=None)

    osm_key: Optional[str] = Field(validation_alias="osm_key", default=None)

    name: Optional[str] = Field(validation_alias="name", default=None)

    country: Optional[str] = Field(validation_alias="country", default=None)

    city: Optional[str] = Field(validation_alias="city", default=None)

    state: Optional[str] = Field(validation_alias="state", default=None)

    street: Optional[str] = Field(validation_alias="street", default=None)

    housenumber: Optional[str] = Field(validation_alias="housenumber", default=None)

    postcode: Optional[str] = Field(validation_alias="postcode", default=None)
