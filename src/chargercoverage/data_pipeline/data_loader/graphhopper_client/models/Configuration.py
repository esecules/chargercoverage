from typing import *

from pydantic import BaseModel, Field

from .Optimization import Optimization
from .Routing import Routing


class Configuration(BaseModel):
    """
    Configuration model
        Specifies general configurations that are taken into account when solving the vehicle routing problem.
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    routing: Optional[Routing] = Field(validation_alias="routing", default=None)

    optimization: Optional[Optimization] = Field(
        validation_alias="optimization", default=None
    )
