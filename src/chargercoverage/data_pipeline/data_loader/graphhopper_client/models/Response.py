from typing import *

from pydantic import BaseModel, Field

from .Solution import Solution


class Response(BaseModel):
    """
    Response model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    copyrights: Optional[List[str]] = Field(validation_alias="copyrights", default=None)

    status: Optional[str] = Field(validation_alias="status", default=None)

    waiting_time_in_queue: Optional[int] = Field(
        validation_alias="waiting_time_in_queue", default=None
    )

    processing_time: Optional[int] = Field(
        validation_alias="processing_time", default=None
    )

    solution: Optional[Solution] = Field(validation_alias="solution", default=None)
