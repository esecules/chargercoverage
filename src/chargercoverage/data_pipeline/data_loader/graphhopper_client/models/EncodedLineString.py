from typing import *

from pydantic import BaseModel, Field


class EncodedLineString(BaseModel):
    """
    EncodedLineString model
        A polyline-encoded list of positions. You&#39;ll need to decode this string in client code. We provide open source code in [Java](https://github.com/graphhopper/graphhopper/blob/e649aaed8d3f4378bf2d8889bbbc2318261eabb2/web-api/src/main/java/com/graphhopper/http/WebHelper.java#L54) and [JavaScript](https://github.com/graphhopper/directions-api-js-client/blob/cf43d1a5bc93a3e8007a44fcfc551117e4fa49bc/src/GHUtil.js#L27).
    """

    model_config = {"populate_by_name": True, "validate_assignment": True}
