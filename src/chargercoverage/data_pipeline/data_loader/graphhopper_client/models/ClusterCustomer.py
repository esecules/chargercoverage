from typing import *

from pydantic import BaseModel, Field

from .ClusterCustomerAddress import ClusterCustomerAddress


class ClusterCustomer(BaseModel):
    """
    ClusterCustomer model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    id: Optional[str] = Field(validation_alias="id", default=None)

    address: Optional[ClusterCustomerAddress] = Field(
        validation_alias="address", default=None
    )

    quantity: Optional[float] = Field(validation_alias="quantity", default=None)
