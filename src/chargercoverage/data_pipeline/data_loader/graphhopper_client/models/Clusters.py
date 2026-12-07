from typing import *

from pydantic import BaseModel, Field

from .ClusterCustomerAddress import ClusterCustomerAddress


class Clusters(BaseModel):
    """
    Clusters model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    name: Optional[str] = Field(validation_alias="name", default=None)

    center: Optional[ClusterCustomerAddress] = Field(
        validation_alias="center", default=None
    )

    min_quantity: Optional[float] = Field(validation_alias="min_quantity", default=None)

    max_quantity: Optional[float] = Field(validation_alias="max_quantity", default=None)
