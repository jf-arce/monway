from datetime import date
from importlib import import_module
from unittest.mock import patch

import pytest
from django.apps import apps
from django.test import Client
from django.utils import timezone

from apps.categories.models import Category
from apps.users.models import User

from .models import RecurringExpense, RecurringExpenseAmount

URL = '/api/personal/recurring-expenses'

pytestmark = pytest.mark.django_db

Change = tuple[str, dict[str, object]]
Row = tuple[str, int, str]


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def logged(client: Client, ana: User) -> Client:
    client.force_login(ana)
    return client


def body(**changes: object) -> dict[str, object]:
    return {
        'name': 'Luz', 'category_id': str(Category.objects.get(slug='servicios').id), 'currency': 'ARS',
        'frequency': 'monthly', 'starts_on': '2026-01-10', 'amount_kind': 'variable', **changes,
    }


def save(client: Client, day: str, changes: dict[str, object], expense_id: str | None = None) -> str:
    with patch('apps.recurring_expenses.api.timezone.localdate', return_value=date.fromisoformat(day)):
        if expense_id is None:
            response = client.post(URL, body(**changes), content_type='application/json')
        else:
            response = client.patch(f'{URL}/{expense_id}', body(**changes), content_type='application/json')
    assert response.status_code in (200, 201)
    return str(response.json()['id'])


def history(client: Client, expense_id: str) -> list[Row]:
    response = client.get(f'{URL}/{expense_id}/amounts')
    assert response.status_code == 200
    return [(row['recorded_on'], row['amount_cents'], row['currency']) for row in response.json()]


@pytest.mark.parametrize(('changes', 'expected'), [
    # Cada cambio suma una fila, la más nueva primero.
    ([('2026-01-10', {'amount_cents': 100}), ('2026-02-10', {'amount_cents': 120})],
     [('2026-02-10', 120, 'ARS'), ('2026-01-10', 100, 'ARS')]),
    # Editar otra cosa no suma nada.
    ([('2026-01-10', {'amount_cents': 100}), ('2026-02-10', {'amount_cents': 100, 'name': 'Edesur'})],
     [('2026-01-10', 100, 'ARS')]),
    # Corregir el mismo día reemplaza.
    ([('2026-01-10', {'amount_cents': 999}), ('2026-01-10', {'amount_cents': 100})],
     [('2026-01-10', 100, 'ARS')]),
    # Volver al importe anterior el mismo día deshace el cambio.
    ([('2026-01-10', {'amount_cents': 100}), ('2026-02-10', {'amount_cents': 999}),
      ('2026-02-10', {'amount_cents': 100})],
     [('2026-01-10', 100, 'ARS')]),
    # Cambiar la moneda también es un cambio.
    ([('2026-01-10', {'amount_cents': 100}), ('2026-02-10', {'amount_cents': 100, 'currency': 'USD'})],
     [('2026-02-10', 100, 'USD'), ('2026-01-10', 100, 'ARS')]),
    # Sin importe no hay nada que guardar, y vaciarlo no borra lo anterior.
    ([('2026-01-10', {})], []),
    ([('2026-01-10', {'amount_cents': 100}), ('2026-02-10', {})], [('2026-01-10', 100, 'ARS')]),
])
def test_keeps_every_change_of_the_amount(logged: Client, changes: list[Change], expected: list[Row]) -> None:
    (first_day, first), *rest = changes
    expense_id = save(logged, first_day, first)
    for day, change in rest:
        save(logged, day, change, expense_id)

    assert history(logged, expense_id) == expected


def test_nobody_else_sees_the_history(client: Client, logged: Client) -> None:
    expense_id = save(logged, '2026-01-10', {'amount_cents': 100})

    client.force_login(User.objects.create_user('beto@example.com'))
    assert client.get(f'{URL}/{expense_id}/amounts').status_code == 404
    client.logout()
    assert client.get(f'{URL}/{expense_id}/amounts').status_code == 401


def test_the_migration_starts_the_history_with_the_current_amount(ana: User) -> None:
    category = Category.objects.get(slug='servicios')
    common = {'owner': ana, 'category': category, 'frequency': 'monthly', 'starts_on': date(2026, 1, 10)}
    rent = RecurringExpense.objects.create(name='Alquiler', amount_kind='fixed', amount_cents=500, **common)
    light = RecurringExpense.objects.create(name='Luz', amount_kind='variable', amount_cents=100, **common)
    RecurringExpense.objects.create(name='Gas', amount_kind='variable', **common)

    import_module('apps.recurring_expenses.migrations.0004_load_amount_history').load_history(apps, None)

    today = timezone.localdate()
    rows = RecurringExpenseAmount.objects.values_list('expense_id', 'amount_cents', 'recorded_on')
    assert set(rows) == {(rent.id, 500, today), (light.id, 100, today)}
