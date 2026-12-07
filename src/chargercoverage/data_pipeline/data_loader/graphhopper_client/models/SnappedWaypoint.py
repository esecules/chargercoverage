from typing import *

from pydantic import BaseModel, Field


class SnappedWaypoint(BaseModel):
    """
    SnappedWaypoint model
        Access point to the road network. It is only available if `return_snapped_waypoints` is true (by default it is false).
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    lon: Optional[float] = Field(validation_alias="lon", default=None)

    lat: Optional[float] = Field(validation_alias="lat", default=None)
