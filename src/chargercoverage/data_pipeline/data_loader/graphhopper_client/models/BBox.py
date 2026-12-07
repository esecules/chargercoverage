from typing import *

from pydantic import BaseModel, Field


class BBox(BaseModel):
    """
    BBox model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    bbox: Optional[List[float]] = Field(validation_alias="bbox", default=None)
