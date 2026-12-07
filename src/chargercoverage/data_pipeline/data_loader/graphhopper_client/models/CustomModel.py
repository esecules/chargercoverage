from typing import *

from pydantic import BaseModel, Field

from .FeatureCollection import FeatureCollection


class CustomModel(BaseModel):
    """
        CustomModel model
            The custom_model modifies the routing behaviour of the specified profile. See the [detailed documentation](#tag/Custom-Model).
    Below is a complete request example in Berlin that limits all speeds to 100km/h, excludes motorways and makes shorter routes a bit more likely than the default due to a higher distance_influence.
    Note that it also includes the `&#34;ch.disable&#34;: true` parameter which is required to make use of `custom_model`.

    ```json
    {
      &#34;points&#34;: [
        [
          13.31543,
          52.509535
        ],
        [
          13.29779,
          52.512434
        ]
      ],
      &#34;profile&#34;: &#34;car&#34;,
      &#34;ch.disable&#34;: true,
      &#34;custom_model&#34;: {
        &#34;speed&#34;: [
          {
            &#34;if&#34;: &#34;true&#34;,
            &#34;limit_to&#34;: &#34;100&#34;
          }
        ],
        &#34;priority&#34;: [
          {
            &#34;if&#34;: &#34;road_class == MOTORWAY&#34;,
            &#34;multiply_by&#34;: &#34;0&#34;
          }
        ],
        &#34;distance_influence&#34;: 100
      }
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

    areas: Optional[FeatureCollection] = Field(validation_alias="areas", default=None)
