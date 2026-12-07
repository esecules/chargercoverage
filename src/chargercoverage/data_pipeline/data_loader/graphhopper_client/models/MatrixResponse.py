from typing import *

from pydantic import BaseModel, Field

from .ResponseInfo import ResponseInfo


class MatrixResponse(BaseModel):
    """
    MatrixResponse model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    distances: Optional[List[List[float]]] = Field(
        validation_alias="distances", default=None
    )

    times: Optional[List[List[float]]] = Field(validation_alias="times", default=None)

    weights: Optional[List[List[float]]] = Field(
        validation_alias="weights", default=None
    )

    info: Optional[ResponseInfo] = Field(validation_alias="info", default=None)

    hints: Optional[List[Dict[str, Any]]] = Field(
        validation_alias="hints", default=None
    )
