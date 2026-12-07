from typing import *

from pydantic import BaseModel, Field


class InternalErrorMessage(BaseModel):
    """
    InternalErrorMessage model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    code: Optional[int] = Field(validation_alias="code", default=None)

    message: Optional[str] = Field(validation_alias="message", default=None)
