from typing import *

from pydantic import BaseModel, Field

from .ReasonEntry import ReasonEntry


class Detail(BaseModel):
    """
    Detail model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    id: Optional[str] = Field(validation_alias="id", default=None)

    code: Optional[int] = Field(validation_alias="code", default=None)

    reason: Optional[str] = Field(validation_alias="reason", default=None)

    reasons: Optional[List[Optional[ReasonEntry]]] = Field(
        validation_alias="reasons", default=None
    )
