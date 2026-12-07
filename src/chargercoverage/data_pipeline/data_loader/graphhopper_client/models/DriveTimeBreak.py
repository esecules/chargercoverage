from typing import *

from pydantic import BaseModel, Field


class DriveTimeBreak(BaseModel):
    """
    DriveTimeBreak model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    duration: int = Field(validation_alias="duration")

    max_driving_time: int = Field(validation_alias="max_driving_time")

    initial_driving_time: Optional[int] = Field(
        validation_alias="initial_driving_time", default=None
    )

    possible_split: Optional[List[int]] = Field(
        validation_alias="possible_split", default=None
    )
