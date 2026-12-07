from typing import *

from pydantic import BaseModel, Field

from .Route import Route


class Solution(BaseModel):
    """
    Solution model
        Only available if status field indicates `finished`.
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    costs: Optional[int] = Field(validation_alias="costs", default=None)

    distance: Optional[int] = Field(validation_alias="distance", default=None)

    time: Optional[int] = Field(validation_alias="time", default=None)

    transport_time: Optional[int] = Field(
        validation_alias="transport_time", default=None
    )

    max_operation_time: Optional[int] = Field(
        validation_alias="max_operation_time", default=None
    )

    waiting_time: Optional[int] = Field(validation_alias="waiting_time", default=None)

    service_duration: Optional[int] = Field(
        validation_alias="service_duration", default=None
    )

    preparation_time: Optional[int] = Field(
        validation_alias="preparation_time", default=None
    )

    setup_time: Optional[int] = Field(validation_alias="setup_time", default=None)

    completion_time: Optional[int] = Field(
        validation_alias="completion_time", default=None
    )

    no_vehicles: Optional[int] = Field(validation_alias="no_vehicles", default=None)

    no_unassigned: Optional[int] = Field(validation_alias="no_unassigned", default=None)

    routes: Optional[List[Optional[Route]]] = Field(
        validation_alias="routes", default=None
    )

    unassigned: Optional[Dict[str, Any]] = Field(
        validation_alias="unassigned", default=None
    )
