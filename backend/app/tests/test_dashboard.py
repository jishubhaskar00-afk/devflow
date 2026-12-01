def test_dashboard_overview_and_notifications_real_data(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={"full_name": "Linus Dev", "email": "linus@example.com", "password": "Password123"},
    ).json()

    headers = {
        "Authorization": f"Bearer {reg['access_token']}",
        "X-Workspace-Id": reg["workspaces"][0]["id"],
    }

    overview = client.get("/api/v1/dashboard/overview", headers=headers)
    assert overview.status_code == 200
    data = overview.json()
    assert data["stats"]["total_projects"] == 0
    assert data["stats"]["connected_repositories"] == 0
    assert data["stats"]["open_bugs"] == 0
    assert data["stats"]["completed_tasks"] == 0
    assert data["stats"]["pending_code_reviews"] == 0
    assert data["stats"]["test_success_rate"] is None
    assert data["unread_notifications"] == 1

    notifs = client.get("/api/v1/dashboard/notifications", headers=headers)
    assert notifs.status_code == 200
    assert len(notifs.json()) == 1

    mark_all = client.post("/api/v1/dashboard/notifications/read-all", headers=headers)
    assert mark_all.status_code == 200

    overview_after = client.get("/api/v1/dashboard/overview", headers=headers).json()
    assert overview_after["unread_notifications"] == 0
