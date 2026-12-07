from typing import *

from pydantic import BaseModel, Field


class ClusterConfigurationClustering(BaseModel):
    """
    ClusterConfigurationClustering model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    num_clusters: Optional[float] = Field(validation_alias="num_clusters", default=None)

    max_quantity: Optional[float] = Field(validation_alias="max_quantity", default=None)

    min_quantity: Optional[float] = Field(validation_alias="min_quantity", default=None)
