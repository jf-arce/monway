import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from apps.users.models import User

from .models import PaymentMethod, PaymentMethodKind


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.mark.django_db
def test_one_cash_per_owner(ana: User) -> None:
    PaymentMethod.objects.create(owner=ana, kind=PaymentMethodKind.CASH, name='Efectivo')
    other = User.objects.create_user('beto@example.com')
    PaymentMethod.objects.create(owner=other, kind=PaymentMethodKind.CASH, name='Efectivo')

    with pytest.raises(IntegrityError), transaction.atomic():
        PaymentMethod.objects.create(owner=ana, kind=PaymentMethodKind.CASH, name='Otro')


@pytest.mark.django_db
@pytest.mark.parametrize('fields', [
    {'kind': 'credit_card', 'closing_day': 0},
    {'kind': 'credit_card', 'due_day': 32},
    {'kind': 'account', 'closing_day': 5},
    {'kind': 'wallet', 'due_day': 5},
    {'kind': 'cash', 'last4': '1234'},
    {'kind': 'wallet', 'provider': 'visa'},
    {'kind': 'credit_card', 'provider': 'uala'},
    {'kind': 'account', 'provider': 'uala'},
    {'kind': 'wallet', 'bank': 'galicia'},
    {'kind': 'account', 'bank': 'uala'},
])
def test_the_database_rejects_invalid_rows(ana: User, fields: dict[str, object]) -> None:
    with pytest.raises(IntegrityError), transaction.atomic():
        PaymentMethod.objects.create(owner=ana, name='Visa', **fields)


@pytest.mark.parametrize('name', ['1234567890123', '4111 1111 1111 1111', '4111-1111-1111-1111 Visa'])
def test_a_full_number_is_rejected_in_the_name(name: str) -> None:
    with pytest.raises(ValidationError):
        PaymentMethod(kind='account', name=name).clean_fields(exclude=['owner'])


def test_short_digit_sequences_are_fine_in_the_name() -> None:
    PaymentMethod(kind='account', name='Cuenta 123456789012', last4='1234').clean_fields(exclude=['owner'])
