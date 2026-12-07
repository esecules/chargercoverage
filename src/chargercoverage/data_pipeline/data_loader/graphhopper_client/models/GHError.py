from typing import *

from pydantic import BaseModel, Field


class GHError(BaseModel):
    """
    GHError model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    message: Optional[str] = Field(validation_alias="message", default=None)

    hints: Optional[List[Dict[str, Any]]] = Field(
        validation_alias="hints", default=None
    )
