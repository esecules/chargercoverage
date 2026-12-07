from typing import *

from pydantic import BaseModel, Field


class JobRelation(BaseModel):
    """
    JobRelation model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    type: str = Field(validation_alias="type")

    ids: List[str] = Field(validation_alias="ids")

    vehicle_id: Optional[str] = Field(validation_alias="vehicle_id", default=None)

    area_radius: Optional[float] = Field(validation_alias="area_radius", default=None)
