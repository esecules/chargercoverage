from typing import *

from pydantic import BaseModel, Field

from .Address import Address
from .TimeWindow import TimeWindow


class Stop(BaseModel):
    """
    Stop model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    address: Optional[Address] = Field(validation_alias="address", default=None)

    duration: Optional[int] = Field(validation_alias="duration", default=None)

    preparation_time: Optional[int] = Field(
        validation_alias="preparation_time", default=None
    )

    setup_time: Optional[int] = Field(validation_alias="setup_time", default=None)

    time_windows: Optional[List[Optional[TimeWindow]]] = Field(
        validation_alias="time_windows", default=None
    )

    group: Optional[str] = Field(validation_alias="group", default=None)
