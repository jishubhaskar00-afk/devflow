from alembic import command
from alembic.config import Config


def test_register_login_refresh_and_logout_flow(client):
    # Register
    reg_resp = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ada Lovelace",
            "email": "Ada@Example.com",
            "password": "StrongPassword123",
            "workspace_name": "Analytical Engine",
        },
    )
    assert reg_resp.status_code == 201, reg_resp.text
    reg_data = reg_resp.json()
    assert reg_data["access_token"]
    assert reg_data["refresh_token"]
    assert reg_data["user"]["email"] == "ada@example.com"
    assert reg_data["workspaces"][0]["name"] == "Analytical Engine"
    assert reg_data["workspaces"][0]["role"] == "owner"

    # Duplicate email returns 409
    dup_resp = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ada Clone",
            "email": "ada@example.com",
            "password": "StrongPassword123",
        },
    )
    assert dup_resp.status_code == 409

    # Wrong password returns 401
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "ada@example.com", "password": "WrongPassword1"},
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["detail"] == "Invalid email or password."

    # Valid login
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "ada@example.com", "password": "StrongPassword123", "remember_me": True},
    )
    assert login_resp.status_code == 200
    tokens = login_resp.json()

    # /auth/me with access token
    me_resp = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["user"]["email"] == "ada@example.com"

    # Refresh token rotation
    refresh_resp = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert refresh_resp.status_code == 200
    rotated = refresh_resp.json()
    assert rotated["refresh_token"] != tokens["refresh_token"]

    # Reusing the old rotated refresh token triggers security revocation
    reuse_resp = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert reuse_resp.status_code == 401

    # New token was also revoked on reuse detection
    after_reuse = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": rotated["refresh_token"]},
    )
    assert after_reuse.status_code == 401


def test_email_verification_and_password_reset_flow(client):
    reg_resp = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Grace Hopper",
            "email": "grace@example.com",
            "password": "CompilerPassword1",
        },
    )
    assert reg_resp.status_code == 201
    dev_verify_token = reg_resp.json()["dev_verification_token"]
    assert dev_verify_token

    verify_resp = client.post("/api/v1/auth/verify-email", json={"token": dev_verify_token})
    assert verify_resp.status_code == 200

    # Forgot password
    forgot_resp = client.post("/api/v1/auth/forgot-password", json={"email": "grace@example.com"})
    assert forgot_resp.status_code == 200
    reset_token = forgot_resp.json()["dev_token"]
    assert reset_token

    # Reset password
    reset_resp = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "new_password": "NewCompilerPassword2"},
    )
    assert reset_resp.status_code == 200

    # Old password fails, new password succeeds
    old_login = client.post(
        "/api/v1/auth/login",
        json={"email": "grace@example.com", "password": "CompilerPassword1"},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/v1/auth/login",
        json={"email": "grace@example.com", "password": "NewCompilerPassword2"},
    )
    assert new_login.status_code == 200


def test_github_oauth_start_unconfigured_graceful(client):
    resp = client.get("/api/v1/auth/github/login")
    assert resp.status_code == 200
    data = resp.json()
    assert data["configured"] is False
    assert data["authorize_url"] is None


def test_alembic_upgrade_head_runs_cleanly(tmp_path, monkeypatch):
    db_file = tmp_path / "alembic_check.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")
    alembic_cfg = Config("alembic.ini")
    alembic_cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_file}")
    command.upgrade(alembic_cfg, "head")
    assert db_file.exists()
