import pytest
from django.test import Client

from .models import User

SIGNUP_URL = '/_allauth/browser/v1/auth/signup'
DATA = {
    'email': 'ana@example.com',
    'password': 'una-clave-larga-93',
    'first_name': 'Ana',
    'last_name': 'Paz',
}


@pytest.mark.django_db
@pytest.mark.parametrize(
    ('extra', 'saved'),
    [({}, ''), ({'phone': '+54 9 11 2345-6789'}, '+5491123456789')],
)
def test_signup_phone_is_optional(client: Client, extra: dict[str, str], saved: str) -> None:
    response = client.post(SIGNUP_URL, {**DATA, **extra}, content_type='application/json')

    assert response.status_code == 200
    assert User.objects.get().phone == saved


@pytest.mark.django_db
def test_signup_rejects_invalid_phone(client: Client) -> None:
    response = client.post(SIGNUP_URL, {**DATA, 'phone': '1234'}, content_type='application/json')

    assert response.status_code == 400
    assert not User.objects.exists()
