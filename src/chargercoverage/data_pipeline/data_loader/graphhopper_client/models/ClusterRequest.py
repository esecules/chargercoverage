from typing import *

from pydantic import BaseModel, Field

from .ClusterConfiguration import ClusterConfiguration
from .ClusterCustomer import ClusterCustomer
from .Clusters import Clusters


class ClusterRequest(BaseModel):
    """
    ClusterRequest model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    configuration: Optional[ClusterConfiguration] = Field(
        validation_alias="configuration", default=None
    )

    clusters: Optional[List[Optional[Clusters]]] = Field(
        validation_alias="clusters", default=None
    )

    customers: Optional[List[Optional[ClusterCustomer]]] = Field(
        validation_alias="customers", default=None
    )
