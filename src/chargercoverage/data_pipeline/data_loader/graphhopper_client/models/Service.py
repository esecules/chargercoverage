from typing import *

from pydantic import BaseModel, Field

from .Address import Address
from .PreferredVehicle import PreferredVehicle
from .TimeWindow import TimeWindow


class Service(BaseModel):
    """
    Service model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    id: str = Field(validation_alias="id")

    type: Optional[str] = Field(validation_alias="type", default=None)

    priority: Optional[int] = Field(validation_alias="priority", default=None)

    name: Optional[str] = Field(validation_alias="name", default=None)

    address: Optional[Address] = Field(validation_alias="address", default=None)

    duration: Optional[int] = Field(validation_alias="duration", default=None)

    preparation_time: Optional[int] = Field(
        validation_alias="preparation_time", default=None
    )

    setup_time: Optional[int] = Field(validation_alias="setup_time", default=None)

    time_windows: Optional[List[Optional[TimeWindow]]] = Field(
        validation_alias="time_windows", default=None
    )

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

    group: Optional[str] = Field(validation_alias="group", default=None)
