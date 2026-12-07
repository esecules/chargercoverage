from typing import *

from pydantic import BaseModel, Field

from .CustomModel import CustomModel
from .VehicleProfileId import VehicleProfileId


class RouteRequest(BaseModel):
    """
    RouteRequest model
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

    locale: Optional[str] = Field(validation_alias="locale", default=None)

    elevation: Optional[bool] = Field(validation_alias="elevation", default=None)

    details: Optional[List[str]] = Field(validation_alias="details", default=None)

    optimize: Optional[str] = Field(validation_alias="optimize", default=None)

    instructions: Optional[bool] = Field(validation_alias="instructions", default=None)

    calc_points: Optional[bool] = Field(validation_alias="calc_points", default=None)

    debug: Optional[bool] = Field(validation_alias="debug", default=None)

    points_encoded: Optional[bool] = Field(
        validation_alias="points_encoded", default=None
    )

    chdisable: Optional[bool] = Field(validation_alias="ch.disable", default=None)

    custom_model: Optional[CustomModel] = Field(
        validation_alias="custom_model", default=None
    )

    headings: Optional[List[int]] = Field(validation_alias="headings", default=None)

    heading_penalty: Optional[int] = Field(
        validation_alias="heading_penalty", default=None
    )

    pass_through: Optional[bool] = Field(validation_alias="pass_through", default=None)

    algorithm: Optional[str] = Field(validation_alias="algorithm", default=None)

    round_tripdistance: Optional[int] = Field(
        validation_alias="round_trip.distance", default=None
    )

    round_tripseed: Optional[int] = Field(
        validation_alias="round_trip.seed", default=None
    )

    alternative_routemax_paths: Optional[int] = Field(
        validation_alias="alternative_route.max_paths", default=None
    )

    alternative_routemax_weight_factor: Optional[float] = Field(
        validation_alias="alternative_route.max_weight_factor", default=None
    )

    alternative_routemax_share_factor: Optional[float] = Field(
        validation_alias="alternative_route.max_share_factor", default=None
    )
