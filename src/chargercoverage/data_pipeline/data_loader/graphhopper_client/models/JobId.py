from typing import *

from pydantic import BaseModel, Field


class JobId(BaseModel):
    """
    JobId model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    job_id: Optional[str] = Field(validation_alias="job_id", default=None)
