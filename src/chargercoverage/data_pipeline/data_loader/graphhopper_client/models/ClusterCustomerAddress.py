from typing import *

from pydantic import BaseModel, Field


class ClusterCustomerAddress(BaseModel):
    """
    ClusterCustomerAddress model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    lon: Optional[float] = Field(validation_alias="lon", default=None)

    lat: Optional[float] = Field(validation_alias="lat", default=None)

    street_hint: Optional[str] = Field(validation_alias="street_hint", default=None)
