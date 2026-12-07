from typing import *

from pydantic import BaseModel, Field


class TimeWindowBreak(BaseModel):
    """
    TimeWindowBreak model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    earliest: int = Field(validation_alias="earliest")

    latest: int = Field(validation_alias="latest")

    duration: int = Field(validation_alias="duration")
