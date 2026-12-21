from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING

import pytest
from django.test import Client

from apps.households.models import Household, HouseholdMember, Role
from apps.payment_methods.models import PaymentMethod
from apps.recurring_expenses.models import RecurringExpense
from apps.users.models import User

from .models import IncomeSource, TaxProfile

if TYPE_CHECKING:
    from django.test.client import _MonkeyPatchedWSGIResponse

URL = '/api/personal/tax-profile'

pytestmark = pytest.mark.django_db


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def logged(client: Client, ana: User) -> Client:
    client.force_login(ana)
    return client


def put(client: Client, payload: dict[str, object]) -> _MonkeyPatchedWSGIResponse:
    return client.put(URL, payload, content_type='application/json')


def monotributo(**extra: object) -> dict[str, object]:
    return {'status': 'monotributo', 'category': 'C', 'fee_cents': 3_000_000, 'fee_due_day': 20, **extra}


def fee_expenses(user: User) -> int:
    return RecurringExpense.objects.filter(owner=user, name='Monotributo').count()


def test_requires_a_session(client: Client) -> None:
    assert client.get(URL).status_code == 401
    assert put(client, {'status': 'none'}).status_code == 401


def test_writes_without_csrf_get_403(ana: User) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(ana)

    assert put(client, {'status': 'none'}).status_code == 403


def test_without_a_profile_the_default_is_returned_and_nothing_is_created(logged: Client, ana: User) -> None:
    response = logged.get(URL)

    assert response.status_code == 200
    assert response.json() == {
        'status': 'none', 'category': '', 'fee_cents': None, 'fee_due_day': None,
        'fee_in_expenses': False, 'no_income': False,
    }
    assert not TaxProfile.objects.filter(owner=ana).exists()


def test_the_profile_is_not_available_under_a_household(logged: Client, ana: User) -> None:
    household = Household.objects.create(name='Casa')
    HouseholdMember.objects.create(household=household, user=ana, role=Role.OWNER, status='active')

    assert logged.get(f'/api/households/{household.id}/tax-profile').status_code == 404


def test_saves_a_monotributo_without_touching_expenses(logged: Client, ana: User) -> None:
    response = put(logged, monotributo())

    assert response.status_code == 200
    assert response.json() == {
        'status': 'monotributo', 'category': 'C', 'fee_cents': 3_000_000, 'fee_due_day': 20,
        'fee_in_expenses': False, 'no_income': False,
    }
    assert logged.get(URL).json() == response.json()
    assert fee_expenses(ana) == 0


def test_the_fee_is_optional(logged: Client) -> None:
    response = put(logged, {'status': 'monotributo', 'category': 'A'})

    assert response.status_code == 200
    assert response.json()['fee_cents'] is None


def test_adding_the_fee_creates_one_monthly_expense(logged: Client, ana: User) -> None:
    response = put(logged, monotributo(add_fee_to_expenses=True))

    assert response.json()['fee_in_expenses'] is True
    expense = RecurringExpense.objects.get(owner=ana)
    assert (expense.name, expense.amount_kind, expense.amount_cents, expense.currency) == (
        'Monotributo', 'fixed', 3_000_000, 'ARS'
    )
    assert (expense.frequency, expense.category.slug, expense.starts_on.day) == ('monthly', 'impuestos', 20)
    assert expense.is_auto_debit is False and expense.payment_method is None
    assert ana.tax_profile.fee_expense == expense


def test_saving_again_updates_the_same_expense(logged: Client, ana: User) -> None:
    put(logged, monotributo(add_fee_to_expenses=True))
    original = RecurringExpense.objects.get(owner=ana)

    put(logged, monotributo(add_fee_to_expenses=True))
    put(logged, monotributo(add_fee_to_expenses=True, fee_cents=4_000_000, category='D'))

    expense = RecurringExpense.objects.get(owner=ana)
    assert expense.id == original.id
    assert expense.amount_cents == 4_000_000
    assert expense.starts_on == original.starts_on
    # Las tres veces fueron el mismo día: queda el último importe.
    assert [row.amount_cents for row in expense.amounts.all()] == [4_000_000]


def test_changing_the_day_moves_the_expense(logged: Client, ana: User) -> None:
    put(logged, monotributo(add_fee_to_expenses=True))

    put(logged, monotributo(add_fee_to_expenses=True, fee_due_day=5))

    assert RecurringExpense.objects.get(owner=ana).starts_on.day == 5


def test_a_manual_payment_method_on_the_expense_survives_an_update(logged: Client, ana: User) -> None:
    put(logged, monotributo(add_fee_to_expenses=True))
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')
    RecurringExpense.objects.filter(owner=ana).update(payment_method=account, is_auto_debit=True)

    put(logged, monotributo(add_fee_to_expenses=True, fee_cents=4_000_000))

    expense = RecurringExpense.objects.get(owner=ana)
    assert (expense.payment_method, expense.is_auto_debit, expense.amount_cents) == (account, True, 4_000_000)


def test_removing_the_fee_deletes_the_expense(logged: Client, ana: User) -> None:
    put(logged, monotributo(add_fee_to_expenses=True))

    response = put(logged, monotributo(add_fee_to_expenses=False))

    assert response.json()['fee_in_expenses'] is False
    assert fee_expenses(ana) == 0
    assert ana.tax_profile.fee_expense is None


@pytest.mark.parametrize('payload', [
    {'status': 'registered'},
    {'status': 'none'},
    {'status': 'none', 'no_income': True},
    monotributo(fee_cents=None, fee_due_day=None),
])
def test_changing_the_condition_removes_the_expense(
    logged: Client, ana: User, payload: dict[str, object]
) -> None:
    put(logged, monotributo(add_fee_to_expenses=True))

    response = put(logged, payload)

    assert response.status_code == 200
    assert fee_expenses(ana) == 0
    assert response.json()['fee_in_expenses'] is False
    if payload['status'] != 'monotributo':
        assert response.json()['fee_cents'] is None and response.json()['category'] == ''


def test_going_back_and_forth_never_leaves_duplicates(logged: Client, ana: User) -> None:
    steps: list[dict[str, object]] = [
        monotributo(add_fee_to_expenses=True),
        {'status': 'registered'},
        monotributo(add_fee_to_expenses=True),
        monotributo(add_fee_to_expenses=True),
        monotributo(add_fee_to_expenses=False),
        monotributo(add_fee_to_expenses=True, fee_due_day=31),
        {'status': 'none'},
        monotributo(add_fee_to_expenses=True),
    ]
    for payload in steps:
        assert put(logged, payload).status_code == 200
        assert fee_expenses(ana) <= 1
    assert fee_expenses(ana) == 1
    assert TaxProfile.objects.filter(owner=ana).count() == 1


def test_if_the_person_deletes_the_expense_the_profile_notices_and_it_can_be_added_again(
    logged: Client, ana: User
) -> None:
    put(logged, monotributo(add_fee_to_expenses=True))
    RecurringExpense.objects.get(owner=ana).delete()

    assert logged.get(URL).json()['fee_in_expenses'] is False

    put(logged, monotributo(add_fee_to_expenses=True))
    assert fee_expenses(ana) == 1


def test_a_day_that_does_not_exist_in_every_month_keeps_the_exact_day(logged: Client, ana: User) -> None:
    put(logged, monotributo(add_fee_to_expenses=True, fee_due_day=31))

    assert RecurringExpense.objects.get(owner=ana).starts_on.day == 31


def test_the_fee_needs_an_amount_and_a_day_to_be_added(logged: Client, ana: User) -> None:
    for extra in ({'fee_cents': None}, {'fee_due_day': None}):
        response = put(logged, monotributo(add_fee_to_expenses=True, **extra))

        assert response.status_code == 422
        assert 'add_fee_to_expenses' in str(response.json())
    assert not TaxProfile.objects.filter(owner=ana).exists()
    assert fee_expenses(ana) == 0


@pytest.mark.parametrize('payload', [
    {'status': 'monotributo'},
    {'status': 'monotributo', 'category': 'Z'},
    monotributo(fee_cents=0),
    monotributo(fee_cents=-1),
    monotributo(fee_cents=1.5),
    monotributo(fee_cents='100'),
    monotributo(fee_due_day=0),
    monotributo(fee_due_day=32),
    monotributo(fee_due_day='5'),
    monotributo(extra=1),
    {'status': 'registered', 'category': 'C'},
    {'status': 'registered', 'no_income': True},
    {'status': 'none', 'fee_cents': 100},
    {'status': 'otra'},
    {},
])
def test_invalid_bodies_are_rejected(logged: Client, ana: User, payload: dict[str, object]) -> None:
    assert put(logged, payload).status_code == 422
    assert not TaxProfile.objects.filter(owner=ana).exists()


def test_no_income_cannot_be_marked_with_income_sources(logged: Client, ana: User) -> None:
    IncomeSource.objects.create(
        owner=ana, kind='salary', frequency='monthly', starts_on=date(2026, 1, 5),
        amount_kind='fixed', amount_cents=100,
    )

    response = put(logged, {'status': 'none', 'no_income': True})

    assert response.status_code == 422
    assert 'no_income' in str(response.json())


def test_no_income_is_saved_and_cleared_by_a_fiscal_status(logged: Client) -> None:
    assert put(logged, {'status': 'none', 'no_income': True}).json()['no_income'] is True

    assert put(logged, {'status': 'registered'}).json()['no_income'] is False


def test_each_person_has_their_own_profile(logged: Client) -> None:
    luis = User.objects.create_user('luis@example.com')
    TaxProfile.objects.create(owner=luis, status='registered')

    assert logged.get(URL).json()['status'] == 'none'
    put(logged, monotributo(add_fee_to_expenses=True))

    luis.tax_profile.refresh_from_db()
    assert luis.tax_profile.status == 'registered'
    assert RecurringExpense.objects.filter(owner=luis).count() == 0


def test_a_fee_edited_from_expenses_is_restored_by_the_profile(logged: Client, ana: User) -> None:
    put(logged, monotributo(add_fee_to_expenses=True))
    RecurringExpense.objects.filter(owner=ana).update(
        amount_kind='variable', amount_cents=None, currency='USD', frequency='annual'
    )

    response = put(logged, monotributo(add_fee_to_expenses=True, fee_cents=4_000_000))

    assert response.status_code == 200
    expense = RecurringExpense.objects.get(owner=ana)
    assert (expense.amount_kind, expense.amount_cents, expense.currency, expense.frequency) == (
        'fixed', 4_000_000, 'ARS', 'monthly'
    )
