import pytest
from allauth.socialaccount.models import SocialAccount
from django.test import Client

from .models import User

ME_URL = '/api/users/me'
PICTURE = 'https://example.com/ana.png'


@pytest.fixture
def ana(client: Client) -> User:
    user = User.objects.create_user('ana@example.com', first_name='Ana', last_name='Paz')
    client.force_login(user)
    return user


@pytest.mark.django_db
def test_requires_a_session(client: Client) -> None:
    assert client.get(ME_URL).status_code == 401


@pytest.mark.django_db
def test_returns_the_account_without_a_photo(client: Client, ana: User) -> None:
    assert client.get(ME_URL).json() == {
        'first_name': 'Ana',
        'last_name': 'Paz',
        'email': 'ana@example.com',
        'avatar_url': None,
        'needs_onboarding': True,
        'setup_hidden': False,
    }


@pytest.mark.django_db
def test_returns_the_google_photo(client: Client, ana: User) -> None:
    SocialAccount.objects.create(
        user=ana, provider='google', uid='123', extra_data={'picture': PICTURE}
    )

    assert client.get(ME_URL).json()['avatar_url'] == PICTURE
