from typing import Any
from uuid import uuid4

from app.core.errors import AppError
from app.schemas.task import TaskRecord, TaskStatus

TASKS: dict[str, TaskRecord] = {}


def create_task(kind: str) -> TaskRecord:
    task = TaskRecord(id=str(uuid4()), kind=kind, status="queued")
    TASKS[task.id] = task
    return task


def get_task(task_id: str) -> TaskRecord:
    task = TASKS.get(task_id)
    if task is None:
        raise AppError(code="task_not_found", message="任务不存在", status_code=404)
    return task


def retry_task(task_id: str) -> TaskRecord:
    task = get_task(task_id)
    updated = task.model_copy(
        update={"status": "queued", "attempts": task.attempts + 1, "error": None}
    )
    TASKS[task_id] = updated
    return updated


def update_task_status(
    task_id: str,
    status: TaskStatus,
    *,
    result: dict[str, Any] | None = None,
    error: str | None = None,
) -> TaskRecord:
    task = get_task(task_id)
    updated = task.model_copy(update={"status": status, "result": result, "error": error})
    TASKS[task_id] = updated
    return updated


def reset_task_state() -> None:
    TASKS.clear()
