from typing import *

from pydantic import BaseModel, Field


class GroupRelation(BaseModel):
    """
    GroupRelation model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    type: str = Field(validation_alias="type")

    groups: List[str] = Field(validation_alias="groups")
