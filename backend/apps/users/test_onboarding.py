from datetime import timedelta

import pytest
from django.test import Client
from django.utils import timezone

from .models import User

ME_URL = '/api/users/me'
ACTIONS = [
    ('onboarding/finish', 'onboarding_finished_at', False, False),
    ('setup/hide', 'setup_hidden_at', True, True),
]

pytestmark = pytest.mark.django_db


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.mark.parametrize('action, field, needs_onboarding, setup_hidden', ACTIONS)
def test_records_the_action_once_for_the_signed_in_user(
    client: Client,
    ana: User,
    action: str,
    field: str,
    needs_onboarding: bool,
    setup_hidden: bool,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    other = User.objects.create_user('other@example.com')
    client.force_login(ana)
    first = timezone.now()
    second = first + timedelta(days=1)
    monkeypatch.setattr('apps.users.api.timezone.now', lambda: first)

    url = f'{ME_URL}/{action}'
    response = client.post(url, {'user_id': str(other.pk)})
    assert response.status_code == 204
    assert response.content == b''
    ana.refresh_from_db()
    recorded_at = getattr(ana, field)
    assert recorded_at == first

    profile = client.get(ME_URL).json()
    assert profile['needs_onboarding'] is needs_onboarding
    assert profile['setup_hidden'] is setup_hidden

    monkeypatch.setattr('apps.users.api.timezone.now', lambda: second)
    response = client.post(url)
    assert response.status_code == 204
    assert response.content == b''
    ana.refresh_from_db()
    assert getattr(ana, field) == recorded_at

    other.refresh_from_db()
    assert other.onboarding_finished_at is None
    assert other.setup_hidden_at is None


@pytest.mark.parametrize('action', ['onboarding/finish', 'setup/hide'])
def test_requires_a_session(client: Client, action: str) -> None:
    assert client.post(f'{ME_URL}/{action}').status_code == 401


@pytest.mark.parametrize('action', ['onboarding/finish', 'setup/hide'])
def test_requires_csrf(ana: User, action: str) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(ana)

    assert client.post(f'{ME_URL}/{action}').status_code == 403
    ana.refresh_from_db()
    assert ana.onboarding_finished_at is None
    assert ana.setup_hidden_at is None
