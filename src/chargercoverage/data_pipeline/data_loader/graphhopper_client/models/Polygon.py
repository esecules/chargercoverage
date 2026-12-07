from typing import *

from pydantic import BaseModel, Field


class Polygon(BaseModel):
    """
    Polygon model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    type: Optional[str] = Field(validation_alias="type", default=None)

    coordinates: Optional[List[List[List[float]]]] = Field(
        validation_alias="coordinates", default=None
    )
