from typing import *

from pydantic import BaseModel, Field


class TimeWindow(BaseModel):
    """
    TimeWindow model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    earliest: Optional[int] = Field(validation_alias="earliest", default=None)

    latest: Optional[int] = Field(validation_alias="latest", default=None)
