import uuid
from datetime import date

import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from apps.categories.models import Category
from apps.households.models import Household
from apps.payment_methods.models import PaymentMethod
from apps.users.models import User

from .models import Expense, InstallmentPlan

pytestmark = pytest.mark.django_db


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


def create(owner: User, **fields: object) -> Expense:
    values: dict[str, object] = {'amount_cents': 1200, 'amount_ars_cents': 1200, 'spent_on': date(2026, 12, 7)}
    return Expense.objects.create(
        owner=owner, category=Category.objects.get(slug='supermercado'), **(values | fields)
    )


@pytest.mark.parametrize('fields', [
    {'amount_cents': 0, 'amount_ars_cents': 0},
    {'amount_cents': -1, 'amount_ars_cents': -1},
    {'amount_ars_cents': 1300},
    {'fx_rate': '1450', 'fx_source': 'oficial'},
    {'currency': 'USD'},
    {'currency': 'USD', 'fx_rate': '1450'},
    {'currency': 'USD', 'fx_rate': '0', 'fx_source': 'manual'},
    {'currency': 'USD', 'fx_rate': '1450', 'fx_source': 'blue'},
])
def test_the_database_rejects_invalid_amounts(ana: User, fields: dict[str, object]) -> None:
    with pytest.raises(IntegrityError), transaction.atomic():
        create(ana, **fields)


def test_only_a_household_expense_says_who_paid(ana: User) -> None:
    create(ana, household=Household.objects.create(name='Casa'), paid_by=ana)

    with pytest.raises(IntegrityError), transaction.atomic():
        create(ana, paid_by=ana)


def test_the_client_id_is_unique_per_person(ana: User) -> None:
    client_id = uuid.uuid4()
    create(ana, client_id=client_id)
    create(User.objects.create_user('beto@example.com'), client_id=client_id)

    with pytest.raises(IntegrityError), transaction.atomic():
        create(ana, client_id=client_id)


@pytest.mark.parametrize(('count', 'first_month'), [(1, date(2026, 12, 1)), (61, date(2026, 12, 1)), (3, date(2026, 12, 7))])
def test_the_database_rejects_invalid_plans(ana: User, count: int, first_month: date) -> None:
    with pytest.raises(IntegrityError), transaction.atomic():
        InstallmentPlan.objects.create(expense=create(ana), count=count, first_month=first_month)


def test_an_expense_outlives_the_person_who_paid_it(ana: User) -> None:
    beto = User.objects.create_user('beto@example.com')
    expense = create(ana, household=Household.objects.create(name='Casa'), paid_by=beto)

    beto.delete()

    expense.refresh_from_db()
    assert expense.paid_by is None


def test_deleting_the_owner_deletes_their_expenses_and_plans(ana: User) -> None:
    visa = PaymentMethod.objects.create(owner=ana, kind='credit_card', name='Visa')
    InstallmentPlan.objects.create(
        expense=create(ana, payment_method=visa), count=3, first_month=date(2026, 12, 1)
    )

    ana.delete()

    assert not Expense.objects.exists()
    assert not InstallmentPlan.objects.exists()


def test_clean_rejects_another_persons_payment_method(ana: User) -> None:
    other = PaymentMethod.objects.create(
        owner=User.objects.create_user('beto@example.com'), kind='account', name='Ajena'
    )
    expense = create(ana)
    expense.payment_method = other

    with pytest.raises(ValidationError) as error:
        expense.full_clean()

    assert 'payment_method' in error.value.message_dict
