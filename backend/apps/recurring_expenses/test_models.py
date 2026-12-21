from datetime import date

import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError

from apps.categories.models import Category
from apps.payment_methods.models import PaymentMethod
from apps.users.models import User

from .models import RecurringExpense

pytestmark = pytest.mark.django_db


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def category() -> Category:
    return Category.objects.get(slug='servicios')


@pytest.mark.parametrize('fields', [
    {'amount_kind': 'variable', 'amount_cents': 0},
    {'amount_kind': 'variable', 'amount_cents': -1},
    {'amount_kind': 'fixed', 'amount_cents': None},
    {'amount_kind': 'fixed', 'amount_cents': 0},
    {'amount_kind': 'fixed', 'amount_cents': -1},
    {'amount_kind': 'variable', 'is_auto_debit': True},
])
def test_the_database_rejects_invalid_rows(
    ana: User, category: Category, fields: dict[str, object]
) -> None:
    with pytest.raises(IntegrityError), transaction.atomic():
        RecurringExpense.objects.create(
            owner=ana, name='Luz', category=category, frequency='monthly', starts_on=date(2026, 1, 31), **fields
        )


def test_deleting_the_user_deletes_their_expenses(ana: User, category: Category) -> None:
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')
    expense = RecurringExpense.objects.create(
        owner=ana, category=category, name='Luz', frequency='monthly',
        starts_on=date(2026, 1, 31), amount_kind='variable', payment_method=account,
    )

    ana.delete()

    assert not RecurringExpense.objects.filter(id=expense.id).exists()


def test_deleting_a_category_in_use_is_protected(ana: User, category: Category) -> None:
    expense = RecurringExpense.objects.create(
        owner=ana, category=category, name='Luz', frequency='monthly',
        starts_on=date(2026, 1, 31), amount_kind='variable',
    )

    with pytest.raises(ProtectedError):
        category.delete()
    assert RecurringExpense.objects.filter(id=expense.id, category=category).exists()


def test_clean_rejects_another_persons_payment_method(ana: User, category: Category) -> None:
    other = PaymentMethod.objects.create(
        owner=User.objects.create_user('beto@example.com'), kind='account', name='Ajena'
    )
    expense = RecurringExpense(
        owner=ana, name='Luz', category=category, frequency='monthly', starts_on=date(2026, 1, 31),
        amount_kind='variable', payment_method=other,
    )

    with pytest.raises(ValidationError) as error:
        expense.full_clean()

    assert 'payment_method' in error.value.message_dict


def test_clean_rejects_auto_debit_with_cash(ana: User, category: Category) -> None:
    cash = PaymentMethod.objects.create(owner=ana, kind='cash', name='Efectivo')
    expense = RecurringExpense(
        owner=ana, name='Luz', category=category, frequency='monthly', starts_on=date(2026, 1, 31),
        amount_kind='variable', payment_method=cash, is_auto_debit=True,
    )

    with pytest.raises(ValidationError) as error:
        expense.full_clean()

    assert 'is_auto_debit' in error.value.message_dict
