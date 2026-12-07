from typing import *

from pydantic import BaseModel, Field


class Cluster(BaseModel):
    """
    Cluster model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    quantity: Optional[float] = Field(validation_alias="quantity", default=None)

    ids: Optional[List[str]] = Field(validation_alias="ids", default=None)
