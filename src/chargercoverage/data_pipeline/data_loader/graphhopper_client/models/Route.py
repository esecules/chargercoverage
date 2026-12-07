from typing import *

from pydantic import BaseModel, Field

from . import EncodedLineString, LineString
from .Activity import Activity


class Route(BaseModel):
    """
    Route model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    vehicle_id: Optional[str] = Field(validation_alias="vehicle_id", default=None)

    distance: Optional[int] = Field(validation_alias="distance", default=None)

    transport_time: Optional[int] = Field(
        validation_alias="transport_time", default=None
    )

    completion_time: Optional[int] = Field(
        validation_alias="completion_time", default=None
    )

    waiting_time: Optional[int] = Field(validation_alias="waiting_time", default=None)

    service_duration: Optional[int] = Field(
        validation_alias="service_duration", default=None
    )

    preparation_time: Optional[int] = Field(
        validation_alias="preparation_time", default=None
    )

    setup_time: Optional[int] = Field(validation_alias="setup_time", default=None)

    activities: Optional[List[Optional[Activity]]] = Field(
        validation_alias="activities", default=None
    )

    points: Optional[List[Tuple[Any, Union[EncodedLineString, LineString]]]] = Field(
        validation_alias="points", default=None
    )
