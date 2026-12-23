from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING
from unittest.mock import patch

import pytest
from django.test import Client

from apps.categories.models import Category
from apps.households.models import Household, HouseholdMember, Role
from apps.payment_methods.models import PaymentMethod
from apps.users.models import User

from .models import RecurringExpense

if TYPE_CHECKING:
    from django.test.client import _MonkeyPatchedWSGIResponse

URL = '/api/personal/recurring-expenses'
STARTS_ON = date(2026, 1, 31)

pytestmark = pytest.mark.django_db


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def logged(client: Client, ana: User) -> Client:
    client.force_login(ana)
    return client


@pytest.fixture
def category() -> Category:
    return Category.objects.get(slug='servicios')


@pytest.fixture
def payload(category: Category) -> dict[str, object]:
    return {
        'name': '  Luz ',
        'category_id': str(category.id),
        'currency': 'ARS',
        'frequency': 'monthly',
        'starts_on': STARTS_ON.isoformat(),
        'amount_kind': 'variable',
    }


@pytest.fixture
def expense(ana: User, category: Category) -> RecurringExpense:
    return RecurringExpense.objects.create(
        owner=ana, name='Luz', category=category,
        frequency='monthly', starts_on=STARTS_ON, amount_kind='fixed', amount_cents=1200,
    )


def post(client: Client, payload: dict[str, object]) -> _MonkeyPatchedWSGIResponse:
    return client.post(URL, payload, content_type='application/json')


def test_requires_a_session(client: Client, payload: dict[str, object], expense: RecurringExpense) -> None:
    assert client.get(URL).status_code == 401
    assert post(client, payload).status_code == 401
    assert client.patch(f'{URL}/{expense.id}', payload, content_type='application/json').status_code == 401
    assert client.delete(f'{URL}/{expense.id}').status_code == 401


def test_writes_without_csrf_get_403(
    ana: User, payload: dict[str, object], expense: RecurringExpense
) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(ana)

    assert post(client, payload).status_code == 403
    assert client.patch(f'{URL}/{expense.id}', payload, content_type='application/json').status_code == 403
    assert client.delete(f'{URL}/{expense.id}').status_code == 403


def test_creates_and_lists_only_my_personal_expenses(
    logged: Client, ana: User, payload: dict[str, object], expense: RecurringExpense
) -> None:
    expense.owner = User.objects.create_user('beto@example.com')
    expense.save()
    RecurringExpense.objects.create(
        owner=ana, household=Household.objects.create(name='Casa'), name='Gas',
        category_id=expense.category_id, frequency='monthly', starts_on=STARTS_ON, amount_kind='variable',
    )

    with patch('apps.recurring_expenses.api.timezone.localdate', return_value=date(2026, 2, 15)):
        fixed = post(logged, payload | {'amount_kind': 'fixed', 'amount_cents': 1200, 'currency': 'USD'})
        variable = post(logged, payload | {'name': 'Gas'})
        listing = logged.get(URL)

    assert fixed.status_code == variable.status_code == 201
    assert fixed.json() | {'id': None} == {
        'id': None, 'name': 'Luz', 'category_id': payload['category_id'], 'amount_kind': 'fixed',
        'amount_cents': 1200, 'currency': 'USD', 'frequency': 'monthly', 'starts_on': '2026-01-31',
        'next_due_on': '2026-02-28', 'pending_count': 1, 'is_auto_debit': False, 'payment_method_id': None, 'paid_on': None, 'image_url': None,
    }
    assert variable.json()['amount_kind'] == 'variable'
    assert variable.json()['amount_cents'] is None
    assert listing.json() == [fixed.json(), variable.json()]


@pytest.mark.parametrize(
    ('frequency', 'starts_on', 'count'),
    [
        ('weekly', date(2026, 2, 2), 4),
        # Lo vencido de meses anteriores también se debe.
        ('monthly', date(2026, 1, 10), 2),
        ('monthly', date(2026, 3, 10), 0),
    ],
)
def test_lists_how_many_payments_are_left_this_month(
    logged: Client, expense: RecurringExpense, frequency: str, starts_on: date, count: int
) -> None:
    RecurringExpense.objects.filter(id=expense.id).update(
        frequency=frequency, starts_on=starts_on, tracked_from=starts_on
    )

    with patch('apps.recurring_expenses.api.timezone.localdate', return_value=date(2026, 2, 15)):
        [listed] = logged.get(URL).json()

    assert listed['pending_count'] == count


def test_edits_and_deletes_an_expense(
    logged: Client, payload: dict[str, object], expense: RecurringExpense
) -> None:
    url = f'{URL}/{expense.id}'
    response = logged.patch(url, payload | {'name': 'Gas'}, content_type='application/json')

    assert response.status_code == 200
    assert response.json()['amount_cents'] is None
    expense.refresh_from_db()
    assert (expense.name, expense.amount_kind, expense.amount_cents) == ('Gas', 'variable', None)

    assert logged.delete(url).status_code == 204
    assert not RecurringExpense.objects.filter(id=expense.id).exists()


def test_a_variable_expense_keeps_its_last_amount(logged: Client, payload: dict[str, object]) -> None:
    created = post(logged, payload | {'amount_cents': 1850000})

    assert created.status_code == 201
    assert (created.json()['amount_kind'], created.json()['amount_cents']) == ('variable', 1850000)
    assert post(logged, payload | {'amount_cents': None}).json()['amount_cents'] is None


def test_switches_between_fixed_and_variable(
    logged: Client, payload: dict[str, object], expense: RecurringExpense
) -> None:
    url = f'{URL}/{expense.id}'

    for fields in (
        {'amount_kind': 'variable', 'amount_cents': 1200},
        {'amount_kind': 'fixed', 'amount_cents': 1500},
        {'amount_kind': 'variable'},
    ):
        response = logged.patch(url, payload | fields, content_type='application/json')
        assert response.status_code == 200
        expense.refresh_from_db()
        assert (expense.amount_kind, expense.amount_cents) == (fields['amount_kind'], fields.get('amount_cents'))


def test_someone_elses_or_unknown_id_is_404(
    logged: Client, payload: dict[str, object], expense: RecurringExpense
) -> None:
    expense.owner = User.objects.create_user('beto@example.com')
    expense.save()

    for expense_id in (expense.id, uuid.uuid4()):
        url = f'{URL}/{expense_id}'
        assert logged.patch(url, payload, content_type='application/json').status_code == 404
        assert logged.delete(url).status_code == 404
    assert RecurringExpense.objects.filter(id=expense.id, amount_kind='fixed').exists()


def test_there_is_no_route_under_a_household(logged: Client, ana: User) -> None:
    casa = Household.objects.create(name='Casa')
    HouseholdMember.objects.create(household=casa, user=ana, role=Role.OWNER)

    assert logged.get(f'/api/households/{casa.id}/recurring-expenses').status_code == 404


@pytest.mark.parametrize('fields', [
    {'amount_kind': 'fixed'},
    {'amount_kind': 'fixed', 'amount_cents': 0},
    {'amount_kind': 'fixed', 'amount_cents': -1},
    {'amount_kind': 'fixed', 'amount_cents': 1.5},
    {'amount_kind': 'fixed', 'amount_cents': 10**14 + 1},
    {'amount_cents': 0},
    {'amount_cents': -1},
    {'amount_cents': 1.5},
    {'extra_field': True},
    {'frequency': 'daily'},
    {'currency': 'EUR'},
    {'name': '  '},
    {'name': 'x' * 61},
])
def test_rejects_invalid_bodies(logged: Client, payload: dict[str, object], fields: dict[str, object]) -> None:
    assert post(logged, payload | fields).status_code == 422


def test_unknown_and_foreign_payment_methods_have_the_same_error(
    logged: Client, payload: dict[str, object]
) -> None:
    other = User.objects.create_user('beto@example.com')
    method = PaymentMethod.objects.create(owner=other, kind='account', name='Cuenta')
    foreign = post(logged, payload | {'payment_method_id': str(method.id)})
    unknown = post(logged, payload | {'payment_method_id': str(uuid.uuid4())})

    assert foreign.status_code == unknown.status_code == 422
    assert foreign.json() == unknown.json()
    assert foreign.json()['detail'][0]['loc'] == ['body', 'payment_method_id']


def test_unknown_category_is_rejected(logged: Client, payload: dict[str, object]) -> None:
    response = post(logged, payload | {'category_id': str(uuid.uuid4())})

    assert response.status_code == 422
    assert response.json()['detail'][0]['loc'] == ['body', 'category_id']


def test_auto_debit_requires_a_payment_method_other_than_cash(
    logged: Client, ana: User, payload: dict[str, object]
) -> None:
    cash = PaymentMethod.objects.create(owner=ana, kind='cash', name='Efectivo')
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')
    payload = payload | {'is_auto_debit': True}

    for payment_method_id in (None, str(cash.id)):
        response = post(logged, payload | {'payment_method_id': payment_method_id})
        assert response.status_code == 422
        assert response.json()['detail'][0]['loc'] == ['body', 'is_auto_debit']

    response = post(logged, payload | {'payment_method_id': str(account.id)})
    assert response.status_code == 201
    assert response.json()['is_auto_debit'] is True
    assert response.json()['payment_method_id'] == str(account.id)


@pytest.mark.parametrize('starts_on', [0, 1767225600, '2026-12-14T00:00:00Z', '14/12/2026', '2026-13-40'])
def test_the_start_date_must_be_a_plain_iso_day(logged: Client, payload: dict[str, object], starts_on: object) -> None:
    assert post(logged, {**payload, 'starts_on': starts_on}).status_code == 422
