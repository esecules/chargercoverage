from typing import *

from pydantic import BaseModel, Field


class Routing(BaseModel):
    """
    Routing model
        This contains all routing specific configurations.
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    calc_points: Optional[bool] = Field(validation_alias="calc_points", default=None)

    consider_traffic: Optional[bool] = Field(
        validation_alias="consider_traffic", default=None
    )

    network_data_provider: Optional[str] = Field(
        validation_alias="network_data_provider", default=None
    )

    curbside_strictness: Optional[str] = Field(
        validation_alias="curbside_strictness", default=None
    )

    fail_fast: Optional[bool] = Field(validation_alias="fail_fast", default=None)

    return_snapped_waypoints: Optional[bool] = Field(
        validation_alias="return_snapped_waypoints", default=None
    )

    snap_preventions: Optional[List[str]] = Field(
        validation_alias="snap_preventions", default=None
    )
