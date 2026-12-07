from typing import *

from pydantic import BaseModel, Field

from .VehicleProfileId import VehicleProfileId


class VehicleType(BaseModel):
    """
    VehicleType model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    type_id: str = Field(validation_alias="type_id")

    profile: Optional[VehicleProfileId] = Field(
        validation_alias="profile", default=None
    )

    capacity: Optional[List[int]] = Field(validation_alias="capacity", default=None)

    speed_factor: Optional[float] = Field(validation_alias="speed_factor", default=None)

    service_time_factor: Optional[float] = Field(
        validation_alias="service_time_factor", default=None
    )

    cost_per_meter: Optional[float] = Field(
        validation_alias="cost_per_meter", default=None
    )

    cost_per_second: Optional[float] = Field(
        validation_alias="cost_per_second", default=None
    )

    cost_per_activation: Optional[float] = Field(
        validation_alias="cost_per_activation", default=None
    )

    consider_traffic: Optional[bool] = Field(
        validation_alias="consider_traffic", default=None
    )

    network_data_provider: Optional[str] = Field(
        validation_alias="network_data_provider", default=None
    )
