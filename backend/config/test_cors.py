import pytest
from django.test import Client
from pytest_django import Settings

ORIGIN = 'https://app.example.com'


@pytest.mark.parametrize(('allowed', 'header'), [([ORIGIN], ORIGIN), ([], None)])
def test_cors_only_for_configured_origins(
    client: Client, settings: Settings, allowed: list[str], header: str | None
) -> None:
    settings.CORS_ALLOWED_ORIGINS = allowed

    response = client.options(
        '/_allauth/browser/v1/auth/login',
        headers={'origin': ORIGIN, 'access-control-request-method': 'POST'},
    )

    assert response.headers.get('access-control-allow-origin') == header
