import pytest

from apps.categories.models import Category
from apps.households.conftest import add_member, casa
from apps.households.models import Household, HouseholdMember, Role
from apps.payment_methods.models import PaymentMethod
from apps.users.models import User

__all__ = ['casa']

PERSONAL = '/api/personal/expenses'


def household_url(household: Household) -> str:
    return f'/api/households/{household.id}/expenses'


@pytest.fixture
def team(casa: Household) -> dict[Role, HouseholdMember]:
    return {role: add_member(casa, f'{role}@example.com', role, first_name=role.label) for role in Role}


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def visa(ana: User) -> PaymentMethod:
    return PaymentMethod.objects.create(owner=ana, kind='credit_card', name='Visa')


@pytest.fixture
def payload() -> dict[str, object]:
    return {
        'amount_cents': 1250000,
        'currency': 'ARS',
        'category_id': str(Category.objects.get(slug='supermercado').id),
        'spent_on': '2026-12-07',
    }
