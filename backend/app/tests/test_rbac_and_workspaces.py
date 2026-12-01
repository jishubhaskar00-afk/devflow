from app.models import WorkspaceMember, WorkspaceRole


def test_workspace_isolation_and_rbac(client, db_session):
    u1 = client.post(
        "/api/v1/auth/register",
        json={"full_name": "Owner One", "email": "owner1@example.com", "password": "Password123"},
    ).json()
    u2 = client.post(
        "/api/v1/auth/register",
        json={"full_name": "User Two", "email": "user2@example.com", "password": "Password123"},
    ).json()

    ws1_id = u1["workspaces"][0]["id"]

    # User Two cannot access Workspace One
    forbidden = client.get(
        "/api/v1/dashboard/overview",
        headers={
            "Authorization": f"Bearer {u2['access_token']}",
            "X-Workspace-Id": ws1_id,
        },
    )
    assert forbidden.status_code == 403

    # Add User Two as viewer -> can read overview, cannot update member roles
    db_session.add(
        WorkspaceMember(
            workspace_id=ws1_id,
            user_id=u2["user"]["id"],
            role=WorkspaceRole.VIEWER.value,
        )
    )
    db_session.commit()

    allowed_read = client.get(
        "/api/v1/dashboard/overview",
        headers={
            "Authorization": f"Bearer {u2['access_token']}",
            "X-Workspace-Id": ws1_id,
        },
    )
    assert allowed_read.status_code == 200
    assert allowed_read.json()["role"] == "viewer"

    denied_admin = client.patch(
        f"/api/v1/workspaces/current/members/{u2['user']['id']}",
        json={"role": "developer"},
        headers={
            "Authorization": f"Bearer {u2['access_token']}",
            "X-Workspace-Id": ws1_id,
        },
    )
    assert denied_admin.status_code == 403

    # Owner can promote User Two to developer
    owner_promote = client.patch(
        f"/api/v1/workspaces/current/members/{u2['user']['id']}",
        json={"role": "developer"},
        headers={
            "Authorization": f"Bearer {u1['access_token']}",
            "X-Workspace-Id": ws1_id,
        },
    )
    assert owner_promote.status_code == 200
    assert owner_promote.json()["role"] == "developer"
