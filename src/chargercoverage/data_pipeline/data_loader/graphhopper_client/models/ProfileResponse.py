from typing import *

from pydantic import BaseModel, Field

from .BBox import BBox
from .CustomModelForProfile import CustomModelForProfile
from .FeatureCollection import FeatureCollection


class ProfileResponse(BaseModel):
    """
    ProfileResponse model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    profile: Optional[str] = Field(validation_alias="profile", default=None)

    bounds: Optional[Union[BBox, FeatureCollection]] = Field(
        validation_alias="bounds", default=None
    )

    custom_model: Optional[CustomModelForProfile] = Field(
        validation_alias="custom_model", default=None
    )

    id: Optional[str] = Field(validation_alias="id", default=None)
