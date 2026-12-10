import pytest
from django.test import Client

THIRTY_DAYS = 60 * 60 * 24 * 30


@pytest.mark.django_db
def test_session_lasts_30_days_and_is_not_renewed(client: Client) -> None:
    data = {
        'email': 'ana@example.com',
        'password': 'Una-clave-larga-93',
        'first_name': 'Ana',
        'last_name': 'Paz',
    }
    signup = client.post('/_allauth/browser/v1/auth/signup', data, content_type='application/json')

    later = client.get('/_allauth/browser/v1/auth/session')

    assert signup.cookies['sessionid']['max-age'] == THIRTY_DAYS
    assert later.status_code == 200
    assert 'sessionid' not in later.cookies
