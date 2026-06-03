from fastapi import APIRouter

from app.core.responses import ApiResponse, ok
from app.schemas.task import TaskCreateRequest, TaskRecord
from app.services.task_service import create_task, get_task, retry_task

router = APIRouter()


@router.post("", response_model=ApiResponse[TaskRecord])
def create_async_task(payload: TaskCreateRequest) -> ApiResponse[TaskRecord]:
    return ok(create_task(payload.kind))


@router.get("/{task_id}", response_model=ApiResponse[TaskRecord])
def read_async_task(task_id: str) -> ApiResponse[TaskRecord]:
    return ok(get_task(task_id))


@router.post("/{task_id}/retry", response_model=ApiResponse[TaskRecord])
def retry_async_task(task_id: str) -> ApiResponse[TaskRecord]:
    return ok(retry_task(task_id))
