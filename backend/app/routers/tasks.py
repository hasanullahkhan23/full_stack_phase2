from typing import Optional, Union

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_session
from app.dependencies import get_current_user
from app.models.task import PriorityEnum
from app.models.user import User
from app.schemas.task import PaginatedTaskResponse, TaskCreate, TaskResponse, TaskUpdate
from app.services.task_service import (
    create_task,
    delete_task,
    get_task,
    get_tasks,
    toggle_task,
    update_task,
)

router = APIRouter()


def _check_ownership(url_user_id: str, current_user: User) -> None:
    if url_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Forbidden.")


@router.get(
    "/{user_id}/tasks",
    summary="List tasks for a user",
    response_model=Union[list[TaskResponse], PaginatedTaskResponse],
)
async def list_tasks(
    user_id: str,
    completed: Optional[bool] = Query(None),
    priority: Optional[PriorityEnum] = Query(None),
    page: Optional[int] = Query(None, ge=1),
    page_size: Optional[int] = Query(None, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> Union[list[TaskResponse], PaginatedTaskResponse]:
    _check_ownership(user_id, current_user)

    use_pagination = page is not None or page_size is not None
    effective_page = page or 1
    effective_page_size = page_size or 20

    tasks, total = await get_tasks(
        user_id=user_id,
        session=session,
        completed=completed,
        priority=priority,
        page=effective_page if use_pagination else None,
        page_size=effective_page_size if use_pagination else None,
    )

    if use_pagination:
        return PaginatedTaskResponse(
            items=[TaskResponse.model_validate(t) for t in tasks],
            total=total,
            page=effective_page,
            page_size=effective_page_size,
            has_more=(effective_page * effective_page_size) < total,
        )

    return [TaskResponse.model_validate(t) for t in tasks]


@router.post(
    "/{user_id}/tasks",
    response_model=TaskResponse,
    status_code=201,
    summary="Create a new task",
)
async def create_task_endpoint(
    user_id: str,
    payload: TaskCreate,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> TaskResponse:
    _check_ownership(user_id, current_user)
    task = await create_task(user_id=user_id, payload=payload, session=session)
    return TaskResponse.model_validate(task)


@router.put(
    "/{user_id}/tasks/{task_id}",
    response_model=TaskResponse,
    summary="Update a task",
    responses={404: {"description": "Task not found"}},
)
async def update_task_endpoint(
    user_id: str,
    task_id: str,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> TaskResponse:
    _check_ownership(user_id, current_user)
    task = await update_task(task_id=task_id, user_id=user_id, payload=payload, session=session)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    return TaskResponse.model_validate(task)


@router.delete(
    "/{user_id}/tasks/{task_id}",
    status_code=204,
    summary="Delete a task",
    responses={404: {"description": "Task not found"}},
)
async def delete_task_endpoint(
    user_id: str,
    task_id: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> Response:
    _check_ownership(user_id, current_user)
    deleted = await delete_task(task_id=task_id, user_id=user_id, session=session)
    if not deleted:
        raise HTTPException(status_code=404, detail="Task not found.")
    return Response(status_code=204)


@router.patch(
    "/{user_id}/tasks/{task_id}/complete",
    response_model=TaskResponse,
    summary="Toggle task completion",
    responses={404: {"description": "Task not found"}},
)
async def toggle_task_endpoint(
    user_id: str,
    task_id: str,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> TaskResponse:
    _check_ownership(user_id, current_user)
    task = await toggle_task(task_id=task_id, user_id=user_id, session=session)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    return TaskResponse.model_validate(task)
