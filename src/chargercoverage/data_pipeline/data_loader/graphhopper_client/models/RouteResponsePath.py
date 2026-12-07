from typing import *

from pydantic import BaseModel, Field

from . import LineString
from .EncodedLineString import EncodedLineString


class RouteResponsePath(BaseModel):
    """
    RouteResponsePath model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    distance: Optional[float] = Field(validation_alias="distance", default=None)

    time: Optional[int] = Field(validation_alias="time", default=None)

    ascend: Optional[float] = Field(validation_alias="ascend", default=None)

    descend: Optional[float] = Field(validation_alias="descend", default=None)

    points: Optional[str] = Field(validation_alias="points", default=None)

    snapped_waypoints: Optional[str] = Field(
        validation_alias="snapped_waypoints", default=None
    )

    points_encoded: Optional[bool] = Field(
        validation_alias="points_encoded", default=None
    )

    bbox: Optional[List[float]] = Field(validation_alias="bbox", default=None)

    instructions: Optional[List[Dict[str, Any]]] = Field(
        validation_alias="instructions", default=None
    )

    details: Optional[Dict[str, Any]] = Field(validation_alias="details", default=None)

    points_order: Optional[List[int]] = Field(
        validation_alias="points_order", default=None
    )
