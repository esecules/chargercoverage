from typing import *

from pydantic import BaseModel, Field

from . import GroupRelation, JobRelation
from .Algorithm import Algorithm
from .Configuration import Configuration
from .CostMatrix import CostMatrix
from .Objective import Objective
from .Service import Service
from .Shipment import Shipment
from .Vehicle import Vehicle
from .VehicleType import VehicleType


class Request(BaseModel):
    """
    Request model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    vehicles: Optional[List[Optional[Vehicle]]] = Field(
        validation_alias="vehicles", default=None
    )

    vehicle_types: Optional[List[Optional[VehicleType]]] = Field(
        validation_alias="vehicle_types", default=None
    )

    services: Optional[List[Optional[Service]]] = Field(
        validation_alias="services", default=None
    )

    shipments: Optional[List[Optional[Shipment]]] = Field(
        validation_alias="shipments", default=None
    )

    relations: Optional[List[Union[JobRelation, GroupRelation]]] = Field(
        validation_alias="relations", default=None
    )

    algorithm: Optional[Algorithm] = Field(validation_alias="algorithm", default=None)

    objectives: Optional[List[Optional[Objective]]] = Field(
        validation_alias="objectives", default=None
    )

    cost_matrices: Optional[List[Optional[CostMatrix]]] = Field(
        validation_alias="cost_matrices", default=None
    )

    configuration: Optional[Configuration] = Field(
        validation_alias="configuration", default=None
    )
