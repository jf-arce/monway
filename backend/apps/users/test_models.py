import uuid

import pytest
from django.test import Client

from .models import User


@pytest.mark.django_db
def test_user_id_is_a_uuid() -> None:
    user = User.objects.create_user('ana@example.com')

    assert isinstance(user.pk, uuid.UUID)


@pytest.mark.django_db
def test_me_does_not_expose_the_id(client: Client) -> None:
    client.force_login(User.objects.create_user('ana@example.com'))

    assert 'id' not in client.get('/api/users/me').json()
