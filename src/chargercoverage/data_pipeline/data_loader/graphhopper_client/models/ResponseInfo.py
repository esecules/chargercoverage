from typing import *

from pydantic import BaseModel, Field


class ResponseInfo(BaseModel):
    """
    ResponseInfo model
        Additional information for your request
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    copyrights: Optional[List[str]] = Field(validation_alias="copyrights", default=None)

    took: Optional[float] = Field(validation_alias="took", default=None)
