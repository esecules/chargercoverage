from typing import *

from pydantic import BaseModel, Field

from .ErrorMessage import ErrorMessage


class BadRequest(BaseModel):
    """
    BadRequest model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    message: Optional[str] = Field(validation_alias="message", default=None)

    hints: Optional[List[Optional[ErrorMessage]]] = Field(
        validation_alias="hints", default=None
    )

    status: Optional[str] = Field(validation_alias="status", default=None)
