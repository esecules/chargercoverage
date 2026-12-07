from typing import *

from pydantic import BaseModel, Field


class Algorithm(BaseModel):
    """
    Algorithm model
        Use `objectives` instead.
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    problem_type: Optional[str] = Field(validation_alias="problem_type", default=None)

    objective: Optional[str] = Field(validation_alias="objective", default=None)
