from typing import Any, Literal

from pydantic import BaseModel, Field

TaskStatus = Literal["queued", "running", "succeeded", "failed"]


class TaskRecord(BaseModel):
    id: str
    status: TaskStatus
    kind: str
    attempts: int = 0
    result: dict[str, Any] | None = None
    error: str | None = None


class TaskCreateRequest(BaseModel):
    kind: str = Field(min_length=1)


class TaskRetryResponse(BaseModel):
    task: TaskRecord
