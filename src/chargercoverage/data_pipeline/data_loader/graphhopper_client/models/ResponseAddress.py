from typing import *

from pydantic import BaseModel, Field

from .SnappedWaypoint import SnappedWaypoint


class ResponseAddress(BaseModel):
    """
    ResponseAddress model
        Address of activity
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    location_id: Optional[str] = Field(validation_alias="location_id", default=None)

    name: Optional[str] = Field(validation_alias="name", default=None)

    lon: Optional[float] = Field(validation_alias="lon", default=None)

    lat: Optional[float] = Field(validation_alias="lat", default=None)

    street_hint: Optional[str] = Field(validation_alias="street_hint", default=None)

    snapped_waypoint: Optional[SnappedWaypoint] = Field(
        validation_alias="snapped_waypoint", default=None
    )
