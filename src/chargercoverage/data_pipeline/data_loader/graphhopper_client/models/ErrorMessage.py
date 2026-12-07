from typing import *

from pydantic import BaseModel, Field


class ErrorMessage(BaseModel):
    """
    ErrorMessage model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    message: Optional[str] = Field(validation_alias="message", default=None)

    details: Optional[str] = Field(validation_alias="details", default=None)
