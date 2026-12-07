from typing import *

from pydantic import BaseModel, Field


class Address(BaseModel):
    """
    Address model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    location_id: str = Field(validation_alias="location_id")

    name: Optional[str] = Field(validation_alias="name", default=None)

    lon: float = Field(validation_alias="lon")

    lat: float = Field(validation_alias="lat")

    street_hint: Optional[str] = Field(validation_alias="street_hint", default=None)

    curbside: Optional[str] = Field(validation_alias="curbside", default=None)
