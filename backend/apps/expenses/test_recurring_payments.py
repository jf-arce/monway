from __future__ import annotations

from collections.abc import Callable, Iterator
from datetime import date
from typing import TYPE_CHECKING
from unittest.mock import patch

import pytest
from django.test import Client

from apps.categories.models import Category
from apps.households.models import Household, Role
from apps.payment_methods.models import PaymentMethod
from apps.recurring_expenses.models import RecurringExpense
from apps.users.models import User

from .conftest import PERSONAL, household_url
from .models import Expense

if TYPE_CHECKING:
    from django.test.client import _MonkeyPatchedWSGIResponse

RECURRING = '/api/personal/recurring-expenses'

pytestmark = pytest.mark.django_db

Payload = dict[str, object]
OnDay = Callable[[str], None]


@pytest.fixture
def on_day() -> Iterator[OnDay]:
    with patch('django.utils.timezone.localdate') as localdate:
        def set_day(day: str) -> None:
            localdate.return_value = date.fromisoformat(day)

        set_day('2026-12-21')
        yield set_day


@pytest.fixture
def logged(client: Client, ana: User) -> Client:
    client.force_login(ana)
    return client


def recurring_body(**changes: object) -> Payload:
    return {
        'name': 'Luz', 'category_id': str(Category.objects.get(slug='servicios').id), 'currency': 'ARS',
        'frequency': 'monthly', 'starts_on': '2026-12-21', 'amount_kind': 'variable', 'amount_cents': 1000,
        **changes,
    }


def add(client: Client, **changes: object) -> str:
    response = client.post(RECURRING, recurring_body(**changes), content_type='application/json')
    assert response.status_code == 201
    return str(response.json()['id'])


def edit(client: Client, recurring: str, **changes: object) -> None:
    response = client.patch(f'{RECURRING}/{recurring}', recurring_body(**changes), content_type='application/json')
    assert response.status_code == 200


def pay(client: Client, recurring: str, due_on: str, **changes: object) -> _MonkeyPatchedWSGIResponse:
    body = {
        'amount_cents': 1000, 'currency': 'ARS', 'spent_on': due_on, 'due_on': due_on, 'note': 'Luz',
        'category_id': str(Category.objects.get(slug='servicios').id), **changes,
    }
    return client.post(f'{RECURRING}/{recurring}/payments', body, content_type='application/json')


def state(client: Client, recurring: str) -> tuple[str, int | None]:
    row = next(row for row in client.get(RECURRING).json() if row['id'] == recurring)
    return row['next_due_on'], row['amount_cents']


def history(client: Client, recurring: str) -> list[int]:
    return [row['amount_cents'] for row in client.get(f'{RECURRING}/{recurring}/amounts').json()]


def test_an_unpaid_expense_stays_overdue(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)

    on_day('2027-02-25')

    assert state(logged, recurring) == ('2026-12-21', 1000)


def test_paying_creates_the_expense_and_moves_to_the_next_due_date(
    logged: Client, on_day: OnDay, visa: PaymentMethod
) -> None:
    recurring = add(logged)

    response = pay(logged, recurring, '2026-12-21', amount_cents=1200, payment_method_id=str(visa.id), is_one_off=True)

    assert response.status_code == 201
    body = response.json()
    assert body['is_recurring_payment'] is True and body['is_one_off'] is False
    month = logged.get(f'{PERSONAL}?month=2026-12').json()
    assert [row['id'] for row in month['expenses']] == [body['id']]
    assert month['total_ars_cents'] == 1200
    assert state(logged, recurring) == ('2027-01-21', 1200)
    assert history(logged, recurring) == [1200, 1000]


def test_a_day_that_a_month_lacks_comes_back(logged: Client, on_day: OnDay) -> None:
    on_day('2027-01-31')
    recurring = add(logged, starts_on='2027-01-31')
    on_day('2027-03-01')

    pay(logged, recurring, '2027-01-31')
    assert state(logged, recurring)[0] == '2027-02-28'
    pay(logged, recurring, '2027-02-28')
    assert state(logged, recurring)[0] == '2027-03-31'


def test_the_same_due_date_is_not_paid_twice(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)
    assert pay(logged, recurring, '2026-12-21').status_code == 201

    assert pay(logged, recurring, '2026-12-21').status_code == 409
    assert Expense.objects.count() == 1


def test_repeating_the_client_id_returns_the_same_payment(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)
    client_id = '3f0b8c1e-0c3b-4b8e-9a57-5d1a8f3b2c10'
    first = pay(logged, recurring, '2026-12-21', client_id=client_id)
    second = pay(logged, recurring, '2026-12-21', client_id=client_id)

    assert (first.status_code, second.status_code) == (201, 200)
    assert first.json() == second.json()


def test_undoing_brings_back_the_due_date_and_the_amount(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)
    payment = pay(logged, recurring, '2026-12-21', amount_cents=1200).json()['id']

    assert logged.delete(f'{PERSONAL}/{payment}').status_code == 204

    assert state(logged, recurring) == ('2026-12-21', 1000)
    assert history(logged, recurring) == [1000]


def test_undoing_the_first_amount_leaves_it_empty(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged, amount_cents=None)
    payment = pay(logged, recurring, '2026-12-21').json()['id']
    assert state(logged, recurring)[1] == 1000

    logged.delete(f'{PERSONAL}/{payment}')

    assert state(logged, recurring)[1] is None


def test_undoing_respects_an_amount_changed_later(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)
    payment = pay(logged, recurring, '2026-12-21', amount_cents=1200).json()['id']
    edit(logged, recurring, amount_cents=1500)

    logged.delete(f'{PERSONAL}/{payment}')

    assert state(logged, recurring)[1] == 1500
    assert history(logged, recurring) == [1500]


def test_correcting_a_payment_corrects_the_history(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)
    created = pay(logged, recurring, '2026-12-21', amount_cents=9999).json()
    body = {
        'amount_cents': 1200, 'currency': 'ARS', 'spent_on': '2026-12-21', 'category_id': created['category_id'],
        'is_one_off': True,
    }

    response = logged.patch(f'{PERSONAL}/{created["id"]}', body, content_type='application/json')

    assert response.json()['is_one_off'] is False
    assert state(logged, recurring) == ('2027-01-21', 1200)
    assert history(logged, recurring) == [1200, 1000]


def test_correcting_an_old_payment_does_not_touch_the_current_amount(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)
    old = pay(logged, recurring, '2026-12-21', amount_cents=1100).json()
    on_day('2027-01-21')
    pay(logged, recurring, '2027-01-21', amount_cents=1300)
    body = {
        'amount_cents': 1200, 'currency': 'ARS', 'spent_on': '2026-12-21', 'category_id': old['category_id'],
    }

    logged.patch(f'{PERSONAL}/{old["id"]}', body, content_type='application/json')

    assert state(logged, recurring) == ('2027-02-21', 1300)
    assert history(logged, recurring) == [1300, 1200, 1000]


def test_paying_in_another_currency_keeps_the_amount(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged, currency='USD', amount_kind='fixed')

    assert pay(logged, recurring, '2026-12-21', amount_cents=1500000).status_code == 201

    assert state(logged, recurring) == ('2027-01-21', 1000)
    assert history(logged, recurring) == [1000]


def test_changing_only_the_frequency_keeps_what_is_owed(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)
    on_day('2027-01-05')

    edit(logged, recurring, frequency='weekly')
    assert state(logged, recurring)[0] == '2026-12-21'

    edit(logged, recurring, frequency='weekly', starts_on='2027-01-10')
    assert state(logged, recurring)[0] == '2027-01-10'


def test_deleting_the_recurring_expense_keeps_its_payments(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)
    payment = pay(logged, recurring, '2026-12-21', amount_cents=1200).json()['id']

    assert logged.delete(f'{RECURRING}/{recurring}').status_code == 204

    assert logged.get(f'{PERSONAL}/{payment}').json()['is_recurring_payment'] is False
    assert logged.delete(f'{PERSONAL}/{payment}').status_code == 204


def test_a_payment_moved_to_a_household_still_counts(
    logged: Client, on_day: OnDay, ana: User, casa: Household
) -> None:
    casa.members.create(user=ana, role=Role.OWNER)
    recurring = add(logged)
    payment = pay(logged, recurring, '2026-12-21').json()['id']

    moved = logged.post(
        f'{PERSONAL}/{payment}/move', {'household_id': str(casa.id)}, content_type='application/json'
    )

    assert moved.status_code == 204
    assert logged.get(f'{household_url(casa)}/{payment}').json()['is_recurring_payment'] is True
    assert state(logged, recurring)[0] == '2027-01-21'


def test_nobody_pays_another_persons_expense(client: Client, logged: Client, on_day: OnDay) -> None:
    recurring = add(logged)

    client.force_login(User.objects.create_user('beto@example.com'))
    assert pay(client, recurring, '2026-12-21').status_code == 404
    client.logout()
    assert pay(client, recurring, '2026-12-21').status_code == 401


def test_an_expense_with_an_old_date_does_not_start_overdue(logged: Client, on_day: OnDay) -> None:
    recurring = add(logged, starts_on='2026-10-05')

    assert state(logged, recurring)[0] == '2027-01-05'
    assert RecurringExpense.objects.get().starts_on == date(2026, 10, 5)


def summary(client: Client) -> dict[str, int]:
    response = client.get(f'{RECURRING}/summary')
    assert response.status_code == 200
    return dict(response.json())


def test_the_summary_counts_what_is_left_until_the_end_of_the_month(logged: Client, on_day: OnDay) -> None:
    add(logged, starts_on='2026-12-21', frequency='weekly', amount_cents=1000)
    add(logged, starts_on='2027-01-05', amount_cents=9000)
    add(logged, currency='USD', amount_cents=1500)
    add(logged, amount_cents=None)

    assert summary(logged) == {
        # El semanal vence el 21 y el 28; el de enero todavía no.
        'pending_ars_cents': 2000, 'pending_usd_cents': 1500,
        'paid_ars_cents': 0, 'paid_usd_cents': 0, 'missing_amount_count': 1,
    }


def test_the_summary_keeps_what_is_overdue_and_adds_what_was_paid_this_month(
    logged: Client, on_day: OnDay
) -> None:
    recurring = add(logged, amount_cents=1000)

    on_day('2027-02-25')
    assert summary(logged)['pending_ars_cents'] == 3000

    assert pay(logged, recurring, '2026-12-21', spent_on='2027-02-25', amount_cents=1200).status_code == 201

    after = summary(logged)
    assert (after['pending_ars_cents'], after['paid_ars_cents']) == (2400, 1200)


def test_the_summary_leaves_out_other_peoples_expenses(logged: Client, client: Client) -> None:
    add(logged)
    client.force_login(User.objects.create_user('beto@example.com'))

    assert summary(client)['pending_ars_cents'] == 0


def test_the_list_says_when_it_was_paid_this_month(logged: Client, on_day: OnDay) -> None:
    paid = add(logged)
    unpaid = add(logged, name='Gas')
    pay(logged, paid, '2026-12-21', spent_on='2026-12-20')

    rows = {row['id']: row['paid_on'] for row in logged.get(RECURRING).json()}
    on_day('2027-01-02')
    next_month = {row['id']: row['paid_on'] for row in logged.get(RECURRING).json()}

    assert rows == {paid: '2026-12-20', unpaid: None}
    assert next_month == {paid: None, unpaid: None}
