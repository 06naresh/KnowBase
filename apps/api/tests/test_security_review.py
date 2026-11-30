"""Phase 13 security-review regression tests."""

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import create_app


def test_baseline_security_headers_are_applied(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.headers["content-security-policy"] == (
        "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    )
    assert response.headers["permissions-policy"] == (
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    )
    assert response.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert "strict-transport-security" not in response.headers


def test_cors_header_is_omitted_for_disallowed_origin(client: TestClient) -> None:
    response = client.get(
        "/api/v1/health", headers={"Origin": "https://unapproved.example"}
    )

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers
    assert response.headers["x-content-type-options"] == "nosniff"


def test_cors_header_is_returned_for_configured_origin(client: TestClient) -> None:
    origin = get_settings().allowed_cors_origins[0]

    response = client.get("/api/v1/health", headers={"Origin": origin})

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def _app_with_unexpected_error() -> FastAPI:
    """Build an isolated app whose route raises an unhandled exception."""
    app = create_app()

    @app.get("/_test/unexpected-error")
    def _unexpected_error() -> None:
        raise RuntimeError("simulated unexpected error")

    return app


def test_unexpected_error_keeps_cors_for_allowed_origin() -> None:
    origin = get_settings().allowed_cors_origins[0]

    with TestClient(_app_with_unexpected_error(), raise_server_exceptions=False) as client:
        response = client.get("/_test/unexpected-error", headers={"Origin": origin})

    assert response.status_code == 500
    assert response.json()["error"]["code"] == "INTERNAL_SERVER_ERROR"
    assert response.headers["access-control-allow-origin"] == origin
    assert response.headers["access-control-allow-credentials"] == "true"
    assert response.headers["vary"] == "Origin"
    assert response.headers["x-content-type-options"] == "nosniff"


def test_unexpected_error_omits_cors_for_disallowed_origin() -> None:
    with TestClient(_app_with_unexpected_error(), raise_server_exceptions=False) as client:
        response = client.get(
            "/_test/unexpected-error", headers={"Origin": "https://unapproved.example"}
        )

    assert response.status_code == 500
    assert "access-control-allow-origin" not in response.headers
