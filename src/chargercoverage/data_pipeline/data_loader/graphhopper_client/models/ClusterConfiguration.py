from typing import *

from pydantic import BaseModel, Field

from .ClusterConfigurationClustering import ClusterConfigurationClustering
from .ClusterConfigurationRouting import ClusterConfigurationRouting


class ClusterConfiguration(BaseModel):
    """
    ClusterConfiguration model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    response_type: Optional[str] = Field(validation_alias="response_type", default=None)

    routing: Optional[ClusterConfigurationRouting] = Field(
        validation_alias="routing", default=None
    )

    clustering: Optional[ClusterConfigurationClustering] = Field(
        validation_alias="clustering", default=None
    )
