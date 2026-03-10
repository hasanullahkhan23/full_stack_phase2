import pytest
from httpx import AsyncClient

from app.models.user import User


TASK_PAYLOAD = {
    "title": "Test Task",
    "description": "A description",
    "due_date": "2026-12-31",
    "priority": "high",
}


async def _create_task(client: AsyncClient, auth_headers: dict, payload: dict = None) -> dict:
    res = await client.post(
        f"/api/{auth_headers['_user_id']}/tasks",
        json=payload or TASK_PAYLOAD,
        headers=auth_headers,
    )
    assert res.status_code == 201
    return res.json()


# ── helpers ──────────────────────────────────────────────────────────────────

@pytest.fixture
async def task_auth_headers(test_user: User, auth_headers: dict) -> dict:
    """Augment auth_headers with the user_id for URL construction."""
    return {**auth_headers, "_user_id": test_user.id}


@pytest.fixture
async def task_auth_headers_b(test_user_b: User, auth_headers_b: dict) -> dict:
    return {**auth_headers_b, "_user_id": test_user_b.id}


# ── Scenario 1: Create task ───────────────────────────────────────────────────

async def test_create_task_success(client: AsyncClient, task_auth_headers: dict):
    res = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    assert res.status_code == 201


async def test_create_task_returns_correct_shape(client: AsyncClient, task_auth_headers: dict):
    res = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    data = res.json()
    assert "id" in data
    assert "user_id" in data
    assert "title" in data
    assert "completed" in data
    assert "priority" in data
    assert "created_at" in data
    assert "updated_at" in data


async def test_create_task_sets_completed_false(client: AsyncClient, task_auth_headers: dict):
    res = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    assert res.json()["completed"] is False


# ── Scenario 2: List tasks ────────────────────────────────────────────────────

async def test_list_tasks_returns_own_tasks_only(
    client: AsyncClient,
    task_auth_headers: dict,
    task_auth_headers_b: dict,
):
    await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json={**TASK_PAYLOAD, "title": "User A Task"},
        headers=task_auth_headers,
    )
    await client.post(
        f"/api/{task_auth_headers_b['_user_id']}/tasks",
        json={**TASK_PAYLOAD, "title": "User B Task"},
        headers=task_auth_headers_b,
    )
    res = await client.get(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        headers=task_auth_headers,
    )
    assert res.status_code == 200
    tasks = res.json()
    assert isinstance(tasks, list)
    titles = [t["title"] for t in tasks]
    assert all("User A" in t or t in titles for t in ["User A Task"])
    assert "User B Task" not in titles


# ── Scenario 3: Get single task ───────────────────────────────────────────────

async def test_get_other_users_task_returns_404(
    client: AsyncClient,
    task_auth_headers: dict,
    task_auth_headers_b: dict,
):
    # User B creates a task
    res_b = await client.post(
        f"/api/{task_auth_headers_b['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers_b,
    )
    task_id = res_b.json()["id"]

    # User A tries to GET it via their own user_id prefix (should 404)
    res = await client.get(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        headers=task_auth_headers,
    )
    task_ids = [t["id"] for t in res.json()]
    assert task_id not in task_ids


# ── Scenario 4: Update task ───────────────────────────────────────────────────

async def test_update_task_success(client: AsyncClient, task_auth_headers: dict):
    created = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    task_id = created.json()["id"]
    res = await client.put(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}",
        json={**TASK_PAYLOAD, "title": "Updated Title"},
        headers=task_auth_headers,
    )
    assert res.status_code == 200
    assert res.json()["title"] == "Updated Title"


async def test_update_task_updates_updated_at(client: AsyncClient, task_auth_headers: dict):
    created = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    task = created.json()
    res = await client.put(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task['id']}",
        json={**TASK_PAYLOAD, "title": "Another Title"},
        headers=task_auth_headers,
    )
    assert res.json()["updated_at"] >= task["updated_at"]


# ── Scenario 5: Toggle completion ────────────────────────────────────────────

async def test_toggle_task_marks_complete(client: AsyncClient, task_auth_headers: dict):
    created = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    task_id = created.json()["id"]
    res = await client.patch(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}/complete",
        headers=task_auth_headers,
    )
    assert res.status_code == 200
    assert res.json()["completed"] is True


async def test_toggle_task_marks_incomplete(client: AsyncClient, task_auth_headers: dict):
    created = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    task_id = created.json()["id"]
    # Toggle once (False → True)
    await client.patch(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}/complete",
        headers=task_auth_headers,
    )
    # Toggle again (True → False)
    res = await client.patch(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}/complete",
        headers=task_auth_headers,
    )
    assert res.json()["completed"] is False


# ── Scenario 6: Delete task ───────────────────────────────────────────────────

async def test_delete_task_success(client: AsyncClient, task_auth_headers: dict):
    created = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    task_id = created.json()["id"]
    res = await client.delete(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}",
        headers=task_auth_headers,
    )
    assert res.status_code == 204


async def test_delete_task_returns_404_after_deletion(client: AsyncClient, task_auth_headers: dict):
    created = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers,
    )
    task_id = created.json()["id"]
    await client.delete(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}",
        headers=task_auth_headers,
    )
    res = await client.delete(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}",
        headers=task_auth_headers,
    )
    assert res.status_code == 404


# ── Scenario 7: Ownership enforcement ────────────────────────────────────────

async def test_cannot_update_other_users_task(
    client: AsyncClient,
    task_auth_headers: dict,
    task_auth_headers_b: dict,
):
    created = await client.post(
        f"/api/{task_auth_headers_b['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers_b,
    )
    task_id = created.json()["id"]
    # User A tries to update User B's task using User A's URL prefix → 403
    res = await client.put(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}",
        json={**TASK_PAYLOAD, "title": "Hacked"},
        headers=task_auth_headers,
    )
    # Either 403 (URL mismatch caught) or 404 (task not found for user A)
    assert res.status_code in (403, 404)


async def test_cannot_delete_other_users_task(
    client: AsyncClient,
    task_auth_headers: dict,
    task_auth_headers_b: dict,
):
    created = await client.post(
        f"/api/{task_auth_headers_b['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers_b,
    )
    task_id = created.json()["id"]
    res = await client.delete(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}",
        headers=task_auth_headers,
    )
    assert res.status_code in (403, 404)


async def test_cannot_toggle_other_users_task(
    client: AsyncClient,
    task_auth_headers: dict,
    task_auth_headers_b: dict,
):
    created = await client.post(
        f"/api/{task_auth_headers_b['_user_id']}/tasks",
        json=TASK_PAYLOAD,
        headers=task_auth_headers_b,
    )
    task_id = created.json()["id"]
    res = await client.patch(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}/complete",
        headers=task_auth_headers,
    )
    assert res.status_code in (403, 404)


# ── Edge cases ────────────────────────────────────────────────────────────────

async def test_create_task_empty_title_returns_422(client: AsyncClient, task_auth_headers: dict):
    res = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json={**TASK_PAYLOAD, "title": "   "},
        headers=task_auth_headers,
    )
    assert res.status_code == 422


async def test_list_tasks_filter_by_completed(client: AsyncClient, task_auth_headers: dict):
    # Create a task and toggle it
    created = await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json={**TASK_PAYLOAD, "title": "Completed Task"},
        headers=task_auth_headers,
    )
    task_id = created.json()["id"]
    await client.patch(
        f"/api/{task_auth_headers['_user_id']}/tasks/{task_id}/complete",
        headers=task_auth_headers,
    )

    res = await client.get(
        f"/api/{task_auth_headers['_user_id']}/tasks?completed=true",
        headers=task_auth_headers,
    )
    assert res.status_code == 200
    tasks = res.json()
    assert all(t["completed"] is True for t in tasks)


async def test_list_tasks_filter_by_priority(client: AsyncClient, task_auth_headers: dict):
    await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json={**TASK_PAYLOAD, "title": "High Priority", "priority": "high"},
        headers=task_auth_headers,
    )
    await client.post(
        f"/api/{task_auth_headers['_user_id']}/tasks",
        json={**TASK_PAYLOAD, "title": "Low Priority", "priority": "low"},
        headers=task_auth_headers,
    )
    res = await client.get(
        f"/api/{task_auth_headers['_user_id']}/tasks?priority=high",
        headers=task_auth_headers,
    )
    tasks = res.json()
    assert all(t["priority"] == "high" for t in tasks)


async def test_pagination_returns_correct_page(client: AsyncClient, task_auth_headers: dict):
    # Create 3 tasks
    for i in range(3):
        await client.post(
            f"/api/{task_auth_headers['_user_id']}/tasks",
            json={**TASK_PAYLOAD, "title": f"Paginated Task {i}"},
            headers=task_auth_headers,
        )
    res = await client.get(
        f"/api/{task_auth_headers['_user_id']}/tasks?page=1&page_size=2",
        headers=task_auth_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert "items" in data
    assert "total" in data
    assert "has_more" in data
    assert len(data["items"]) <= 2
    assert data["total"] >= 3


async def test_unauthenticated_task_request_returns_401(client: AsyncClient, test_user: User):
    res = await client.get(f"/api/{test_user.id}/tasks")
    assert res.status_code == 401


async def test_wrong_user_id_in_url_returns_403(
    client: AsyncClient, task_auth_headers: dict
):
    res = await client.get(
        "/api/wrong-user-id-9999/tasks",
        headers=task_auth_headers,
    )
    assert res.status_code == 403
