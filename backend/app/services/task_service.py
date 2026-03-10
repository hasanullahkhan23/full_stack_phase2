from datetime import UTC, datetime
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models.task import PriorityEnum, Task
from app.schemas.task import TaskCreate, TaskUpdate


async def get_tasks(
    user_id: str,
    session: AsyncSession,
    completed: Optional[bool] = None,
    priority: Optional[PriorityEnum] = None,
    page: Optional[int] = None,
    page_size: Optional[int] = None,
) -> tuple[list[Task], int]:
    query = select(Task).where(Task.user_id == user_id)

    if completed is not None:
        query = query.where(Task.completed == completed)
    if priority is not None:
        query = query.where(Task.priority == priority)

    query = query.order_by(Task.created_at.desc())

    # Get total count before pagination
    count_result = await session.execute(query)
    all_tasks = count_result.scalars().all()
    total = len(all_tasks)

    if page is not None and page_size is not None:
        offset = (page - 1) * page_size
        paginated = all_tasks[offset : offset + page_size]
        return list(paginated), total

    return list(all_tasks), total


async def get_task(task_id: str, user_id: str, session: AsyncSession) -> Optional[Task]:
    result = await session.execute(
        select(Task).where(Task.id == task_id, Task.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def create_task(user_id: str, payload: TaskCreate, session: AsyncSession) -> Task:
    task = Task(
        user_id=user_id,
        title=payload.title,
        description=payload.description,
        due_date=payload.due_date,
        priority=payload.priority,
        completed=False,
    )
    session.add(task)
    await session.commit()
    await session.refresh(task)
    return task


async def update_task(
    task_id: str, user_id: str, payload: TaskUpdate, session: AsyncSession
) -> Optional[Task]:
    task = await get_task(task_id, user_id, session)
    if not task:
        return None
    task.title = payload.title
    task.description = payload.description
    task.due_date = payload.due_date
    task.priority = payload.priority
    task.updated_at = datetime.now(UTC)
    session.add(task)
    await session.commit()
    await session.refresh(task)
    return task


async def delete_task(task_id: str, user_id: str, session: AsyncSession) -> bool:
    task = await get_task(task_id, user_id, session)
    if not task:
        return False
    await session.delete(task)
    await session.commit()
    return True


async def toggle_task(task_id: str, user_id: str, session: AsyncSession) -> Optional[Task]:
    task = await get_task(task_id, user_id, session)
    if not task:
        return None
    task.completed = not task.completed
    task.updated_at = datetime.now(UTC)
    session.add(task)
    await session.commit()
    await session.refresh(task)
    return task
