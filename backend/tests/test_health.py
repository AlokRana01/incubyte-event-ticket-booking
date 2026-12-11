import httpx


async def test_health_check_returns_ok(client: httpx.AsyncClient) -> None:
    """GET /api/health should return 200 OK and status payload."""
    response = await client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
