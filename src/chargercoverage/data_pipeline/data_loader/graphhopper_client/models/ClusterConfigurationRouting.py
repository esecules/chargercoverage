from typing import *

from pydantic import BaseModel, Field

from .VehicleProfileId import VehicleProfileId


class ClusterConfigurationRouting(BaseModel):
    """
    ClusterConfigurationRouting model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    profile: Optional[VehicleProfileId] = Field(
        validation_alias="profile", default=None
    )

    cost_per_second: Optional[float] = Field(
        validation_alias="cost_per_second", default=None
    )

    cost_per_meter: Optional[float] = Field(
        validation_alias="cost_per_meter", default=None
    )
