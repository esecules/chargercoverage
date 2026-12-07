from typing import *

from pydantic import BaseModel, Field

from .Address import Address
from .DriveTimeBreak import DriveTimeBreak
from .Shift import Shift
from .TimeWindowBreak import TimeWindowBreak


class Vehicle(BaseModel):
    """
    Vehicle model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    vehicle_id: str = Field(validation_alias="vehicle_id")

    type_id: Optional[str] = Field(validation_alias="type_id", default=None)

    shifts: Optional[List[Optional[Shift]]] = Field(
        validation_alias="shifts", default=None
    )

    start_address: Optional[Address] = Field(
        validation_alias="start_address", default=None
    )

    end_address: Optional[Address] = Field(validation_alias="end_address", default=None)

    break_: Optional[Union[TimeWindowBreak, DriveTimeBreak]] = Field(
        validation_alias="break", default=None
    )

    return_to_depot: Optional[bool] = Field(
        validation_alias="return_to_depot", default=None
    )

    earliest_start: Optional[int] = Field(
        validation_alias="earliest_start", default=None
    )

    latest_end: Optional[int] = Field(validation_alias="latest_end", default=None)

    latest_start: Optional[int] = Field(validation_alias="latest_start", default=None)

    departure_preference: Optional[str] = Field(
        validation_alias="departure_preference", default=None
    )

    skills: Optional[List[str]] = Field(validation_alias="skills", default=None)

    max_distance: Optional[int] = Field(validation_alias="max_distance", default=None)

    max_driving_time: Optional[int] = Field(
        validation_alias="max_driving_time", default=None
    )

    max_service_time: Optional[int] = Field(
        validation_alias="max_service_time", default=None
    )

    max_working_time: Optional[int] = Field(
        validation_alias="max_working_time", default=None
    )

    max_route_duration: Optional[int] = Field(
        validation_alias="max_route_duration", default=None
    )

    max_jobs: Optional[int] = Field(validation_alias="max_jobs", default=None)

    min_jobs: Optional[int] = Field(validation_alias="min_jobs", default=None)

    max_activities: Optional[int] = Field(
        validation_alias="max_activities", default=None
    )

    move_to_end_address: Optional[bool] = Field(
        validation_alias="move_to_end_address", default=None
    )
