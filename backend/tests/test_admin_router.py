import pytest
from unittest.mock import AsyncMock, patch
from fastapi import FastAPI
from fastapi.testclient import TestClient

# Import the router (will fail until router is created — that's correct TDD)
from app.routers.admin import router

test_app = FastAPI()
test_app.include_router(router)
client = TestClient(test_app)


class TestTriggerBsmiScrape:
    def test_returns_200(self):
        with patch("app.routers.admin.BsmiScrapeService") as mock_cls:
            mock_instance = mock_cls.return_value
            mock_instance.run = AsyncMock(return_value={
                "status": "success", "inserted": 5, "updated": 1, "skipped": 0, "errors": 0
            })
            resp = client.post("/api/v1/admin/scrape/bsmi")
        assert resp.status_code == 200

    def test_returns_result_dict(self):
        with patch("app.routers.admin.BsmiScrapeService") as mock_cls:
            mock_instance = mock_cls.return_value
            mock_instance.run = AsyncMock(return_value={
                "status": "success", "inserted": 5, "updated": 1, "skipped": 0, "errors": 0
            })
            resp = client.post("/api/v1/admin/scrape/bsmi")
        data = resp.json()
        assert "status" in data
        assert "inserted" in data

    def test_returns_500_on_error(self):
        with patch("app.routers.admin.BsmiScrapeService") as mock_cls:
            mock_instance = mock_cls.return_value
            mock_instance.run = AsyncMock(side_effect=RuntimeError("network error"))
            resp = client.post("/api/v1/admin/scrape/bsmi")
        assert resp.status_code == 500


class TestListScrapeLogs:
    def test_list_scrape_logs_returns_200(self):
        with patch("app.routers.admin.get_scrape_logs") as mock_logs:
            mock_logs.return_value = []
            resp = client.get("/api/v1/admin/scrape/logs")
        assert resp.status_code == 200

    def test_list_scrape_logs_returns_list(self):
        with patch("app.routers.admin.get_scrape_logs") as mock_logs:
            mock_logs.return_value = []
            resp = client.get("/api/v1/admin/scrape/logs")
        assert isinstance(resp.json(), list)
