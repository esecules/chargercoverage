from typing import *

from pydantic import BaseModel, Field


class CustomModelForProfile(BaseModel):
    """
        CustomModelForProfile model
            The custom_model modifies the routing behaviour of the given `profile`. See the [detailed documentation](#tag/Custom-Model).
    Here is a complete example that limits all speeds to 100km/h, avoids motorways and makes shorter routes a bit more likely than the default due to a higher distance_influence.

    ```json
    {
      &#34;speed&#34;: [
        {
          &#34;if&#34;: &#34;true&#34;,
          &#34;limit_to&#34;: 100
        }
      ],
      &#34;priority&#34;: [
        {
          &#34;if&#34;: &#34;road_class == MOTORWAY&#34;,
          &#34;multiply_by&#34;: 0.1
        }
      ],
      &#34;distance_influence&#34;: 100
    }
    ```

    """

    model_config = {"populate_by_name": True, "validate_assignment": True}

    speed: Optional[List[Dict[str, Any]]] = Field(
        validation_alias="speed", default=None
    )

    priority: Optional[List[Dict[str, Any]]] = Field(
        validation_alias="priority", default=None
    )

    distance_influence: Optional[float] = Field(
        validation_alias="distance_influence", default=None
    )

    areas: Optional[Dict[str, Any]] = Field(validation_alias="areas", default=None)
