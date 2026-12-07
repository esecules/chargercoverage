from typing import *

from pydantic import BaseModel, Field

from .Address import Address
from .DriveTimeBreak import DriveTimeBreak
from .TimeWindowBreak import TimeWindowBreak


class Shift(BaseModel):
    """
    Shift model
        Shift of vehicle.
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    shift_id: Optional[str] = Field(validation_alias="shift_id", default=None)

    start_address: Optional[Address] = Field(
        validation_alias="start_address", default=None
    )

    end_address: Optional[Address] = Field(validation_alias="end_address", default=None)

    earliest_start: Optional[int] = Field(
        validation_alias="earliest_start", default=None
    )

    latest_end: Optional[int] = Field(validation_alias="latest_end", default=None)

    latest_start: Optional[int] = Field(validation_alias="latest_start", default=None)

    departure_preference: Optional[str] = Field(
        validation_alias="departure_preference", default=None
    )

    return_to_depot: Optional[bool] = Field(
        validation_alias="return_to_depot", default=None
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

    break_: Optional[Union[TimeWindowBreak, DriveTimeBreak]] = Field(
        validation_alias="break", default=None
    )
