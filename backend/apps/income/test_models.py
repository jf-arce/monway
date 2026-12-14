from datetime import date

import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import RestrictedError

from apps.categories.models import Category
from apps.payment_methods.models import PaymentMethod
from apps.recurring_expenses.models import RecurringExpense
from apps.users.models import User

from .models import IncomeSource, TaxProfile

pytestmark = pytest.mark.django_db

START_DATE = date(2026, 1, 31)


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def account(ana: User) -> PaymentMethod:
    return PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')


@pytest.fixture
def fee_expense(ana: User) -> RecurringExpense:
    return RecurringExpense.objects.create(
        owner=ana, name='Cuota', category=Category.objects.get(slug='servicios'),
        amount_kind='fixed', amount_cents=1000, frequency='monthly', starts_on=START_DATE,
    )


@pytest.mark.parametrize('fields', [
    {'amount_cents': None},
    {'amount_cents': 0},
    {'amount_cents': -1},
    {'amount_kind': 'varies', 'amount_cents': 0},
    {'amount_kind': 'varies', 'amount_cents': -1},
    {'frequency': 'irregular'},
    {'starts_on': None},
    {'kind': 'rent', 'has_bonus': True},
    {'kind': 'benefit', 'has_bonus': True},
    {'kind': 'other', 'has_bonus': True},
])
def test_database_rejects_invalid_income(ana: User, fields: dict[str, object]) -> None:
    defaults = {
        'kind': 'salary', 'amount_kind': 'fixed', 'amount_cents': 1000, 'frequency': 'monthly', 'starts_on': START_DATE,
    }
    with pytest.raises(IntegrityError), transaction.atomic():
        IncomeSource.objects.create(owner=ana, **(defaults | fields))


@pytest.mark.parametrize('amount_cents', [None, 1000])
def test_variable_income_can_repeat_with_or_without_average(ana: User, amount_cents: int | None) -> None:
    for _ in range(2):
        IncomeSource.objects.create(
            owner=ana, kind='pension', amount_kind='varies', amount_cents=amount_cents,
            frequency='irregular', has_bonus=True,
        )

    assert ana.income_sources.count() == 2


@pytest.mark.parametrize('fields', [
    {'category': ''},
    {'category': 'L'},
    {'status': 'none'},
    {'status': 'registered'},
    {'fee_cents': 0},
    {'fee_cents': -1},
    {'fee_due_day': 0},
    {'fee_due_day': 32},
    {'status': 'none', 'category': '', 'fee_cents': 1000, 'fee_due_day': None},
    {'status': 'none', 'category': '', 'fee_cents': None, 'fee_due_day': 1},
    {'no_income': True},
    {'status': 'registered', 'category': '', 'fee_cents': None, 'fee_due_day': None, 'no_income': True},
])
def test_database_rejects_invalid_tax_profile(ana: User, fields: dict[str, object]) -> None:
    defaults = {'status': 'monotributo', 'category': 'A', 'fee_cents': 1000, 'fee_due_day': 31}
    with pytest.raises(IntegrityError), transaction.atomic():
        TaxProfile.objects.create(owner=ana, **(defaults | fields))


@pytest.mark.parametrize(('fee_cents', 'fee_due_day'), [(None, None), (None, 1), (1000, None)])
def test_fee_expense_requires_amount_and_day(
    ana: User, fee_expense: RecurringExpense, fee_cents: int | None, fee_due_day: int | None,
) -> None:
    with pytest.raises(IntegrityError), transaction.atomic():
        TaxProfile.objects.create(
            owner=ana, status='monotributo', category='A', fee_expense=fee_expense,
            fee_cents=fee_cents, fee_due_day=fee_due_day,
        )


def test_tax_profile_is_unique_per_user(ana: User) -> None:
    TaxProfile.objects.create(owner=ana, no_income=True)

    with pytest.raises(IntegrityError), transaction.atomic():
        TaxProfile.objects.create(owner=ana)


def test_fee_expense_is_unique(ana: User, fee_expense: RecurringExpense) -> None:
    fields = {'status': 'monotributo', 'category': 'A', 'fee_expense': fee_expense, 'fee_cents': 1000, 'fee_due_day': 1}
    TaxProfile.objects.create(owner=ana, **fields)
    beto = User.objects.create_user('beto@example.com')

    with pytest.raises(IntegrityError), transaction.atomic():
        TaxProfile.objects.create(owner=beto, **fields)


@pytest.mark.parametrize('kind', ['account', 'credit_card'])
def test_clean_rejects_foreign_account_or_credit_card(ana: User, kind: str) -> None:
    owner = User.objects.create_user('beto@example.com') if kind == 'account' else ana
    method = PaymentMethod.objects.create(owner=owner, kind=kind, name='Medio')
    income = IncomeSource(
        owner=ana, kind='salary', amount_kind='fixed', amount_cents=1000,
        frequency='monthly', starts_on=START_DATE, deposit_to=method,
    )

    with pytest.raises(ValidationError) as error:
        income.full_clean()

    assert 'deposit_to' in error.value.message_dict


@pytest.fixture
def income(ana: User, account: PaymentMethod) -> IncomeSource:
    return IncomeSource.objects.create(
        owner=ana, kind='salary', amount_kind='fixed', amount_cents=1000,
        frequency='monthly', starts_on=START_DATE, deposit_to=account, has_bonus=True,
    )


def test_deleting_user_deletes_income_and_tax_profile(ana: User, income: IncomeSource) -> None:
    profile = TaxProfile.objects.create(owner=ana)

    ana.delete()

    assert not IncomeSource.objects.filter(id=income.id).exists()
    assert not TaxProfile.objects.filter(id=profile.id).exists()


def test_deleting_deposit_method_in_use_is_restricted(account: PaymentMethod, income: IncomeSource) -> None:
    with pytest.raises(RestrictedError):
        account.delete()

    assert IncomeSource.objects.filter(id=income.id, deposit_to=account).exists()


def test_deleting_fee_expense_preserves_tax_profile(ana: User, fee_expense: RecurringExpense) -> None:
    profile = TaxProfile.objects.create(
        owner=ana, status='monotributo', category='K', fee_expense=fee_expense,
        fee_cents=1000, fee_due_day=31,
    )

    fee_expense.delete()

    profile.refresh_from_db()
    assert profile.fee_expense is None
    assert profile.fee_cents == 1000
    assert profile.fee_due_day == 31
