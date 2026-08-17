from typing import Literal

from pydantic import BaseModel, ConfigDict

MonitoringStatus = Literal["ACTIVE", "PAUSED"]


class MonitoringStatusPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: MonitoringStatus
