from typing import *

from pydantic import BaseModel, Field


class VehicleProfileId(BaseModel):
    """
    VehicleProfileId model
        The routing profile. It determines the network, speed and other physical attributes used when computing the route. See the section about [routing profiles](#tag/Map-Data-and-Routing-Profiles) for more details and valid profile values.
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}
