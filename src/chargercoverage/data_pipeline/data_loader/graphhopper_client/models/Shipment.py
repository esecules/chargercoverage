from typing import *

from pydantic import BaseModel, Field

from .PreferredVehicle import PreferredVehicle
from .Stop import Stop


class Shipment(BaseModel):
    """
    Shipment model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    id: str = Field(validation_alias="id")

    name: Optional[str] = Field(validation_alias="name", default=None)

    priority: Optional[int] = Field(validation_alias="priority", default=None)

    pickup: Stop = Field(validation_alias="pickup")

    delivery: Stop = Field(validation_alias="delivery")

    size: Optional[List[int]] = Field(validation_alias="size", default=None)

    required_skills: Optional[List[str]] = Field(
        validation_alias="required_skills", default=None
    )

    allowed_vehicles: Optional[List[str]] = Field(
        validation_alias="allowed_vehicles", default=None
    )

    disallowed_vehicles: Optional[List[str]] = Field(
        validation_alias="disallowed_vehicles", default=None
    )

    preferred_vehicles: Optional[List[Optional[PreferredVehicle]]] = Field(
        validation_alias="preferred_vehicles", default=None
    )

    max_time_in_vehicle: Optional[int] = Field(
        validation_alias="max_time_in_vehicle", default=None
    )
