from typing import *

from pydantic import BaseModel, Field


class PreferredVehicle(BaseModel):
    """
    PreferredVehicle model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    vehicle_id: Optional[str] = Field(validation_alias="vehicle_id", default=None)

    priority: Optional[int] = Field(validation_alias="priority", default=None)
