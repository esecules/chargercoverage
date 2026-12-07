from typing import *

from pydantic import BaseModel, Field

from .Cluster import Cluster


class ClusterResponse(BaseModel):
    """
    ClusterResponse model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    copyrights: Optional[List[str]] = Field(validation_alias="copyrights", default=None)

    status: Optional[str] = Field(validation_alias="status", default=None)

    waiting_time_in_queue: Optional[float] = Field(
        validation_alias="waiting_time_in_queue", default=None
    )

    processing_time: Optional[float] = Field(
        validation_alias="processing_time", default=None
    )

    clusters: Optional[List[Optional[Cluster]]] = Field(
        validation_alias="clusters", default=None
    )
