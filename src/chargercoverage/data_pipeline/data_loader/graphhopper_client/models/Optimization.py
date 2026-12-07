from typing import *

from pydantic import BaseModel, Field


class Optimization(BaseModel):
    """
    Optimization model
        This contains all optimization specific configurations.
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    free_insertion: Optional[bool] = Field(
        validation_alias="free_insertion", default=None
    )

    free_insertion_exempt_groups: Optional[List[str]] = Field(
        validation_alias="free_insertion_exempt_groups", default=None
    )

    auto_assign_radius: Optional[float] = Field(
        validation_alias="auto_assign_radius", default=None
    )
