from typing import *

from pydantic import BaseModel, Field


class Objective(BaseModel):
    """
    Objective model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    type: str = Field(validation_alias="type")

    value: str = Field(validation_alias="value")

    level: Optional[int] = Field(validation_alias="level", default=None)
