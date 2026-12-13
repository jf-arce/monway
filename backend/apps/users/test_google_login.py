from typing import Any
from urllib.parse import parse_qs, urlsplit

import pytest
from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from django.test import Client
from pytest_django.fixtures import Settings

from .models import User

REDIRECT_URL = '/_allauth/browser/v1/auth/provider/redirect'
SESSION_URL = '/_allauth/browser/v1/auth/session'
CALLBACK_URL = '/accounts/google/login/callback/'
FRONTEND_URL = 'http://testserver/auth/login'
CLAIMS = {
    'sub': '1234567890',
    'email': 'ana@example.com',
    'email_verified': True,
    'given_name': 'Ana',
    'family_name': 'Paz',
    'picture': 'https://example.com/ana.png',
}


# Reemplaza los pedidos a Google: el canje del código y la lectura del id_token.
@pytest.fixture(autouse=True)
def google(settings: Settings, monkeypatch: pytest.MonkeyPatch) -> None:
    settings.SOCIALACCOUNT_PROVIDERS = {
        'google': {
            **settings.SOCIALACCOUNT_PROVIDERS['google'],
            'APPS': [{'client_id': 'id', 'secret': 'secreto'}],
        }
    }

    def get_access_token(*args: Any, **kwargs: Any) -> dict[str, str]:
        return {'access_token': 'token', 'id_token': 'id-token'}

    def decode_id_token(*args: Any) -> dict[str, Any]:
        return dict(CLAIMS)

    monkeypatch.setattr(OAuth2Client, 'get_access_token', get_access_token)
    monkeypatch.setattr(GoogleOAuth2Adapter, '_decode_id_token', decode_id_token)


def start_login(client: Client, callback_url: str = FRONTEND_URL) -> str:
    data = {'provider': 'google', 'process': 'login', 'callback_url': callback_url}
    response = client.post(REDIRECT_URL, data)
    assert response.status_code == 302
    return response['Location']


def log_in_with_google(client: Client) -> None:
    state = parse_qs(urlsplit(start_login(client)).query)['state'][0]

    response = client.get(CALLBACK_URL, {'code': 'codigo', 'state': state})

    assert response.status_code == 302
    assert response['Location'] == FRONTEND_URL
    assert client.get(SESSION_URL).status_code == 200


@pytest.mark.django_db
def test_redirects_to_google_with_pkce(client: Client) -> None:
    url = urlsplit(start_login(client))
    query = parse_qs(url.query)

    assert url.netloc == 'accounts.google.com'
    assert query['redirect_uri'] == [f'http://testserver{CALLBACK_URL}']
    assert query['code_challenge_method'] == ['S256']


@pytest.mark.django_db
def test_first_login_creates_the_account(client: Client) -> None:
    log_in_with_google(client)

    user = User.objects.get()
    assert (user.email, user.first_name, user.last_name) == ('ana@example.com', 'Ana', 'Paz')
    assert not user.has_usable_password()
    assert user.socialaccount_set.get().extra_data['picture'] == CLAIMS['picture']


@pytest.mark.django_db
def test_existing_email_is_linked_and_loses_its_password(client: Client) -> None:
    User.objects.create_user('ana@example.com', 'Una-clave-larga-93')

    log_in_with_google(client)

    user = User.objects.get()
    assert user.socialaccount_set.get().provider == 'google'
    assert not user.has_usable_password()


@pytest.mark.django_db
def test_cancelling_returns_to_the_frontend_with_an_error(client: Client) -> None:
    state = parse_qs(urlsplit(start_login(client)).query)['state'][0]

    response = client.get(CALLBACK_URL, {'error': 'access_denied', 'state': state})

    assert response['Location'].startswith(f'{FRONTEND_URL}?error=cancelled')
    assert not User.objects.exists()


@pytest.mark.django_db
def test_lost_state_returns_to_the_login_screen(client: Client) -> None:
    response = client.get(CALLBACK_URL, {'code': 'codigo', 'state': 'desconocido'})

    assert response.status_code == 302
    assert response['Location'].startswith(f'{FRONTEND_URL}?error=')


@pytest.mark.django_db
def test_google_returns_to_the_invite_the_person_came_from(client: Client) -> None:
    callback_url = f'{FRONTEND_URL}?next=%2Finvite%2Fabc123'
    state = parse_qs(urlsplit(start_login(client, callback_url)).query)['state'][0]

    response = client.get(CALLBACK_URL, {'code': 'codigo', 'state': state})

    assert response.status_code == 302
    assert response['Location'] == callback_url
    assert client.get(SESSION_URL).status_code == 200
