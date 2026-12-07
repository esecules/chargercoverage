from typing import *

from pydantic import BaseModel, Field


class CostMatrix(BaseModel):
    """
    CostMatrix model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    type: Optional[str] = Field(validation_alias="type", default=None)

    location_ids: Optional[List[str]] = Field(
        validation_alias="location_ids", default=None
    )

    data: Optional[Dict[str, Any]] = Field(validation_alias="data", default=None)

    profile: Optional[str] = Field(validation_alias="profile", default=None)
