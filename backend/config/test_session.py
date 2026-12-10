import pytest
from django.test import Client

from apps.users.models import User

THIRTY_DAYS = 60 * 60 * 24 * 30


@pytest.mark.django_db
def test_every_request_renews_the_session_for_30_days(client: Client) -> None:
    client.force_login(User.objects.create(email='ana@example.com'))

    response = client.get('/_allauth/browser/v1/auth/session')

    assert response.cookies['sessionid']['max-age'] == THIRTY_DAYS
