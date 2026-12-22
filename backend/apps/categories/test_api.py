import pytest
from django.test import Client

from apps.users.models import User

from .models import Category

URL = '/api/categories'


@pytest.mark.django_db
def test_requires_a_session(client: Client) -> None:
    assert client.get(URL).status_code == 401


@pytest.mark.django_db
def test_lists_the_system_categories_in_order(client: Client) -> None:
    client.force_login(User.objects.create_user('ana@example.com'))

    response = client.get(URL)

    assert response.status_code == 200
    body = response.json()
    assert [c['slug'] for c in body] == [
        'vivienda', 'servicios', 'impuestos', 'supermercado', 'comida-afuera', 'transporte', 'auto',
        'salud', 'educacion', 'mascotas', 'ocio', 'suscripciones', 'ropa', 'tecnologia', 'muebles', 'regalos', 'otros',
    ]
    assert body[0] | {'id': None} == {'id': None, 'slug': 'vivienda', 'name': 'Vivienda', 'icon': 'house'}


@pytest.mark.django_db
def test_has_no_write_routes(client: Client) -> None:
    client.force_login(User.objects.create_user('ana@example.com'))

    assert client.post(URL, {'name': 'X'}, content_type='application/json').status_code == 405
    assert Category.objects.filter(name='X').count() == 0
