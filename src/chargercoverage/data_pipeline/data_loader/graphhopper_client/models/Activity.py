from typing import *

from pydantic import BaseModel, Field

from .ResponseAddress import ResponseAddress
from .TimeWindow import TimeWindow


class Activity(BaseModel):
    """
    Activity model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    type: Optional[str] = Field(validation_alias="type", default=None)

    id: Optional[str] = Field(validation_alias="id", default=None)

    name: Optional[str] = Field(validation_alias="name", default=None)

    location_id: Optional[str] = Field(validation_alias="location_id", default=None)

    address: Optional[ResponseAddress] = Field(validation_alias="address", default=None)

    arr_time: Optional[int] = Field(validation_alias="arr_time", default=None)

    end_time: Optional[int] = Field(validation_alias="end_time", default=None)

    end_date_time: Optional[str] = Field(validation_alias="end_date_time", default=None)

    arr_date_time: Optional[str] = Field(validation_alias="arr_date_time", default=None)

    waiting_time: Optional[int] = Field(validation_alias="waiting_time", default=None)

    preparation_time: Optional[int] = Field(
        validation_alias="preparation_time", default=None
    )

    setup_time: Optional[int] = Field(validation_alias="setup_time", default=None)

    distance: Optional[int] = Field(validation_alias="distance", default=None)

    driving_time: Optional[int] = Field(validation_alias="driving_time", default=None)

    load_before: Optional[List[int]] = Field(
        validation_alias="load_before", default=None
    )

    load_after: Optional[List[int]] = Field(validation_alias="load_after", default=None)

    priority: Optional[int] = Field(validation_alias="priority", default=None)

    group: Optional[str] = Field(validation_alias="group", default=None)

    departure_window: Optional[Dict[str, Any]] = Field(
        validation_alias="departure_window", default=None
    )

    time_window: Optional[Tuple[TimeWindow, Any]] = Field(
        validation_alias="time_window", default=None
    )
