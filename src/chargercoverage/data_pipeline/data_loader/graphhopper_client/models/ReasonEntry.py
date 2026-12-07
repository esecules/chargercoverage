from typing import *

from pydantic import BaseModel, Field


class ReasonEntry(BaseModel):
    """
    ReasonEntry model
        A single reason entry with code and human-readable description
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    code: Optional[int] = Field(validation_alias="code", default=None)

    reason: Optional[str] = Field(validation_alias="reason", default=None)
