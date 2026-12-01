"""Integration tests for FastAPI endpoints, ownership, applications, and vacancies."""

from fastapi.testclient import TestClient


def test_health_and_seeded_config(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    cfg = client.get("/api/v1/config")
    assert cfg.status_code == 200
    data = cfg.json()
    assert data["ai_provider"] == "local"
    assert len(data["languages"]) == 3
    assert len(data["cities"]) >= 7

    jobs = client.get("/api/v1/jobs?page_size=50")
    assert jobs.status_code == 200
    assert jobs.json()["total"] >= 40


def test_end_to_end_worker_employer_workflow_and_security(client: TestClient):
    # Create two isolated TestClients to represent Employer A, Employer B, and Worker W
    from app.main import app

    with TestClient(app) as emp_a, TestClient(app) as emp_b, TestClient(app) as worker:
        # 1. Start demo sessions
        r = emp_a.post("/api/v1/auth/demo-session", json={"role": "employer", "preferred_language": "hi-IN", "name": "Employer A", "city": "Pune"})
        assert r.status_code == 200
        assert r.json()["profile"]["user"]["role"] == "employer"

        r = emp_b.post("/api/v1/auth/demo-session", json={"role": "employer", "preferred_language": "en-IN", "name": "Employer B", "city": "Mumbai"})
        assert r.status_code == 200

        r = worker.post("/api/v1/auth/demo-session", json={"role": "worker", "preferred_language": "mr-IN", "name": "Worker W", "city": "Pune"})
        assert r.status_code == 200

        # 2. Worker cannot post a job
        forbidden_post = worker.post(
            "/api/v1/jobs",
            json={
                "title": "Illegal Post",
                "category": "construction",
                "description": "Should fail for worker role",
                "city": "Pune",
                "wage_amount": 800,
                "wage_frequency": "daily",
                "employment_type": "daily",
                "vacancies": 1,
            },
        )
        assert forbidden_post.status_code == 403

        # 3. Employer A posts a job with 1 vacancy
        created = emp_a.post(
            "/api/v1/jobs",
            json={
                "title": "Test Tile Mason",
                "category": "construction",
                "description": "Bathroom tile fitting in Kothrud",
                "city": "Pune",
                "locality": "Kothrud",
                "wage_amount": 950,
                "wage_frequency": "daily",
                "employment_type": "daily",
                "vacancies": 1,
                "work_start_time": "09:00 AM",
                "work_end_time": "06:00 PM",
            },
        )
        assert created.status_code == 201
        job_id = created.json()["id"]

        # 4. Employer B cannot edit, pause, or view applicants for Employer A's job
        assert emp_b.patch(f"/api/v1/jobs/{job_id}", json={"wage_amount": 100}).status_code == 403
        assert emp_b.post(f"/api/v1/jobs/{job_id}/pause").status_code == 403
        assert emp_b.get(f"/api/v1/employer/jobs/{job_id}/applications").status_code == 403

        # 5. Worker discovers newly created job, saves it, and applies
        search = worker.get("/api/v1/jobs?category=construction&city=Pune&search=Tile")
        assert search.status_code == 200
        ids = [j["id"] for j in search.json()["items"]]
        assert job_id in ids

        assert worker.post(f"/api/v1/saved-jobs/{job_id}").status_code == 201
        saved = worker.get("/api/v1/saved-jobs").json()["items"]
        assert any(j["id"] == job_id for j in saved)

        apply_res = worker.post(
            f"/api/v1/jobs/{job_id}/apply",
            json={"applicant_name": "Worker W", "message": "Experienced in floor tiles"},
        )
        assert apply_res.status_code == 201
        app_id = apply_res.json()["id"]

        # 6. Duplicate application prevented
        dup_res = worker.post(f"/api/v1/jobs/{job_id}/apply", json={"message": "Again"})
        assert dup_res.status_code == 409

        # 7. Cannot delete job with existing application
        assert emp_a.delete(f"/api/v1/jobs/{job_id}").status_code == 409

        # 8. Employer B cannot accept/reject Employer A's application
        assert emp_b.patch(f"/api/v1/applications/{app_id}/status", json={"status": "accepted"}).status_code == 403

        # 9. Employer A accepts application -> vacancy decrements from 1 to 0 -> job closes
        accept_res = emp_a.patch(
            f"/api/v1/applications/{app_id}/status",
            json={"status": "accepted"},
        )
        assert accept_res.status_code == 200
        assert accept_res.json()["status"] == "accepted"

        job_after = emp_a.get(f"/api/v1/jobs/{job_id}").json()
        assert job_after["vacancies"] == 0
        assert job_after["status"] == "closed"

        # 10. Worker sees updated accepted status in My Applications
        my_apps = worker.get("/api/v1/applications").json()["items"]
        matched = [a for a in my_apps if a["id"] == app_id]
        assert len(matched) == 1
        assert matched[0]["status"] == "accepted"

        # 11. Employer dashboard reflects real DB stats
        dash = emp_a.get("/api/v1/dashboard/employer").json()
        assert dash["stats"]["total_jobs"] >= 1
        assert dash["stats"]["total_applications"] >= 1


def test_voice_parse_and_invalid_inputs(client: TestClient):
    res = client.post(
        "/api/v1/voice/parse-search",
        json={"text": "मुझे पुणे में मजदूरी का काम चाहिए", "language": "hi-IN"},
    )
    assert res.status_code == 200
    assert res.json()["extracted"]["category"] == "construction"
    assert res.json()["extracted"]["city"] == "Pune"

    bad = client.post("/api/v1/voice/parse-job", json={"text": "", "language": "hi-IN"})
    assert bad.status_code == 422
