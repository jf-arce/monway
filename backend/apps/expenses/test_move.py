import uuid
from datetime import date

import pytest
from django.test import Client

from apps.categories.models import Category
from apps.households.conftest import add_member
from apps.households.models import Household, MemberStatus, Role
from apps.payment_methods.models import PaymentMethod
from apps.users.models import User

from .conftest import PERSONAL, household_url
from .models import Expense, InstallmentPlan

pytestmark = pytest.mark.django_db


@pytest.fixture
def expense(ana: User, visa: PaymentMethod) -> Expense:
    expense = Expense.objects.create(
        owner=ana, category=Category.objects.get(slug='supermercado'), payment_method=visa,
        amount_cents=2000, currency='USD', fx_rate='1450', fx_source='tarjeta', amount_ars_cents=2900000,
        spent_on=date(2026, 12, 7), is_one_off=True,
    )
    InstallmentPlan.objects.create(expense=expense, count=3, first_month=date(2026, 12, 1))
    return expense


def move(client: Client, expense_id: uuid.UUID, household_id: uuid.UUID) -> int:
    url = f'{PERSONAL}/{expense_id}/move'
    return client.post(url, {'household_id': str(household_id)}, content_type='application/json').status_code


def join(household: Household, user: User, role: Role, status: MemberStatus = MemberStatus.ACTIVE) -> None:
    household.members.create(user=user, role=role, status=status)


@pytest.mark.parametrize('role', [Role.OWNER, Role.ADMIN, Role.MEMBER])
def test_moves_the_expense_with_everything_it_had(
    client: Client, ana: User, casa: Household, expense: Expense, role: Role
) -> None:
    join(casa, ana, role)
    client.force_login(ana)
    before = client.get(f'{PERSONAL}/{expense.id}').json()

    assert move(client, expense.id, casa.id) == 204

    assert client.get(f'{PERSONAL}/{expense.id}').status_code == 404
    after = client.get(f'{household_url(casa)}/{expense.id}').json()
    assert after == before | {'paid_by': {'id': str(ana.id), 'name': 'ana@example.com'}}


def test_a_viewer_cannot_move_it(client: Client, ana: User, casa: Household, expense: Expense) -> None:
    join(casa, ana, Role.VIEWER)
    client.force_login(ana)

    assert move(client, expense.id, casa.id) == 403
    expense.refresh_from_db()
    assert expense.household is None


def test_only_to_a_household_where_i_am_active(
    client: Client, ana: User, casa: Household, expense: Expense
) -> None:
    client.force_login(ana)
    assert move(client, expense.id, casa.id) == 404
    assert move(client, expense.id, uuid.uuid4()) == 404

    join(casa, ana, Role.MEMBER, MemberStatus.PENDING)
    assert move(client, expense.id, casa.id) == 404


def test_nobody_moves_another_persons_expense(client: Client, casa: Household, expense: Expense) -> None:
    client.force_login(add_member(casa, 'beto@example.com', Role.OWNER).user)

    assert move(client, expense.id, casa.id) == 404


def test_a_household_expense_cannot_be_moved(client: Client, ana: User, casa: Household, expense: Expense) -> None:
    join(casa, ana, Role.OWNER)
    client.force_login(ana)
    move(client, expense.id, casa.id)

    assert move(client, expense.id, casa.id) == 404
    response = client.post(f'{household_url(casa)}/{expense.id}/move', {}, content_type='application/json')
    assert response.status_code == 404
