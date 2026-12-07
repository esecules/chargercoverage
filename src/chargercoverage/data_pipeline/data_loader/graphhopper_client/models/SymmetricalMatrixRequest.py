from typing import *

from pydantic import BaseModel, Field

from .VehicleProfileId import VehicleProfileId


class SymmetricalMatrixRequest(BaseModel):
    """
    SymmetricalMatrixRequest model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    profile: Optional[VehicleProfileId] = Field(
        validation_alias="profile", default=None
    )

    points: Optional[List[List[float]]] = Field(validation_alias="points", default=None)

    point_hints: Optional[List[str]] = Field(
        validation_alias="point_hints", default=None
    )

    snap_preventions: Optional[List[str]] = Field(
        validation_alias="snap_preventions", default=None
    )

    curbsides: Optional[List[str]] = Field(validation_alias="curbsides", default=None)

    out_arrays: Optional[List[str]] = Field(validation_alias="out_arrays", default=None)

    fail_fast: Optional[bool] = Field(validation_alias="fail_fast", default=None)
