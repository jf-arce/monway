import pytest
from django.test import Client

from .models import User

SIGNUP_URL = '/_allauth/browser/v1/auth/signup'
DATA = {
    'email': 'ana@example.com',
    'password': 'Una-clave-larga-93',
    'first_name': 'Ana',
    'last_name': 'Paz',
}


@pytest.mark.django_db
@pytest.mark.parametrize(
    ('extra', 'saved'),
    [
        ({}, ''),
        ({'phone': '+54 9 11 2345-6789'}, '+5491123456789'),
        ({'phone': '+543814123456'}, '+5493814123456'),
        ({'phone': '+59899123456'}, '+59899123456'),
    ],
)
def test_signup_phone_is_optional(client: Client, extra: dict[str, str], saved: str) -> None:
    response = client.post(SIGNUP_URL, {**DATA, **extra}, content_type='application/json')

    assert response.status_code == 200
    assert User.objects.get().phone == saved


@pytest.mark.django_db
@pytest.mark.parametrize(
    'extra',
    [
        {'phone': '1234'},
        {'phone': '+10000000000'},
        {'phone': '+541523456789'},
        {'password': 'una-clave-larga-93'},
        {'password': 'Una-clave-larga'},
    ],
)
def test_signup_rejects_invalid_data(client: Client, extra: dict[str, str]) -> None:
    response = client.post(SIGNUP_URL, {**DATA, **extra}, content_type='application/json')

    assert response.status_code == 400
    assert not User.objects.exists()


@pytest.mark.django_db
@pytest.mark.parametrize(
    'extra',
    [
        {'email': 'maximiliano@example.com', 'password': 'Maximiliano1'},
        {'first_name': 'Maximiliano', 'password': 'Maximiliano1'},
        {'last_name': 'Etcheverry', 'password': 'Etcheverry1'},
    ],
)
def test_signup_rejects_password_similar_to_account_data(
    client: Client, extra: dict[str, str]
) -> None:
    response = client.post(SIGNUP_URL, {**DATA, **extra}, content_type='application/json')

    assert response.status_code == 400
    assert [(e['code'], e['param']) for e in response.json()['errors']] == [
        ('password_too_similar', 'password')
    ]
    assert not User.objects.exists()
