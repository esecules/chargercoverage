from typing import *

from pydantic import BaseModel, Field

from .VehicleProfileId import VehicleProfileId


class MatrixRequest(BaseModel):
    """
    MatrixRequest model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    profile: Optional[VehicleProfileId] = Field(
        validation_alias="profile", default=None
    )

    from_points: Optional[List[List[float]]] = Field(
        validation_alias="from_points", default=None
    )

    to_points: Optional[List[List[float]]] = Field(
        validation_alias="to_points", default=None
    )

    from_point_hints: Optional[List[str]] = Field(
        validation_alias="from_point_hints", default=None
    )

    to_point_hints: Optional[List[str]] = Field(
        validation_alias="to_point_hints", default=None
    )

    snap_preventions: Optional[List[str]] = Field(
        validation_alias="snap_preventions", default=None
    )

    from_curbsides: Optional[List[str]] = Field(
        validation_alias="from_curbsides", default=None
    )

    to_curbsides: Optional[List[str]] = Field(
        validation_alias="to_curbsides", default=None
    )

    out_arrays: Optional[List[str]] = Field(validation_alias="out_arrays", default=None)

    fail_fast: Optional[bool] = Field(validation_alias="fail_fast", default=None)
