from typing import *

from pydantic import BaseModel, Field


class Pickup(BaseModel):
    """
    Pickup model
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}
