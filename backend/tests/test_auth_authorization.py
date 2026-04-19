from __future__ import annotations

import os
import tempfile
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient

_TEST_DATA_DIR = Path(tempfile.gettempdir()) / "ear_auth_tests"
_TEST_DATA_DIR.mkdir(parents=True, exist_ok=True)
os.environ["BOND_AUTH_DATABASE_URL"] = f"sqlite:///{(_TEST_DATA_DIR / 'auth.sqlite3').as_posix()}"
os.environ["BOND_DATABASE_PATH"] = str(_TEST_DATA_DIR / "bond.sqlite3")
os.environ["BOND_NOTIFICATION_DATABASE_PATH"] = str(_TEST_DATA_DIR / "notifications.sqlite3")

from bond_portfolio_service.presentation.api.main import create_app


def _register_and_login(client: TestClient) -> tuple[dict[str, object], str]:
    suffix = uuid4().hex[:10]
    email = f"auth-{suffix}@example.com"
    username = f"auth_{suffix}"
    password = "Str0ngPass123"

    register_response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "username": username,
            "password": password,
            "full_name": "Auth Test",
        },
    )
    assert register_response.status_code == 201
    user = register_response.json()

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )
    assert login_response.status_code == 200
    access_token = login_response.json()["access_token"]
    return user, access_token


def test_cannot_save_portfolio_for_another_user() -> None:
    client = TestClient(create_app())
    _, access_token = _register_and_login(client)
    headers = {"Authorization": f"Bearer {access_token}"}

    response = client.post(
        "/portfolio/saved",
        headers=headers,
        json={
            "user_id": "another-user-id",
            "name": "Unauthorized portfolio write",
            "positions": [{"isin": "TST00000001", "quantity": 1}],
        },
    )

    assert response.status_code == 403
    assert "another user" in response.json()["detail"].lower()


def test_cannot_read_dashboard_for_another_user() -> None:
    client = TestClient(create_app())
    _, access_token = _register_and_login(client)
    headers = {"Authorization": f"Bearer {access_token}"}

    response = client.get(
        "/portfolio/dashboard",
        headers=headers,
        params={"user_id": "another-user-id"},
    )

    assert response.status_code == 403
    assert "another user" in response.json()["detail"].lower()
