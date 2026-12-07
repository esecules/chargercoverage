from typing import *

from pydantic import BaseModel, Field


class ProfileGetResponse(BaseModel):
    """
    ProfileGetResponse model
        The existing custom profiles including their ids
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}
