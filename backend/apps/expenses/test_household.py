import uuid
from collections.abc import Iterator
from datetime import date
from unittest.mock import patch

import pytest
from django.test import Client

from apps.households.conftest import add_member
from apps.households.models import Household, HouseholdMember, MemberStatus, Role
from apps.payment_methods.models import PaymentMethod

from .conftest import household_url
from .models import Expense
from .test_api import error_field, patch_expense, post

pytestmark = pytest.mark.django_db

Payload = dict[str, object]
Team = dict[Role, HouseholdMember]


@pytest.fixture(autouse=True)
def today() -> Iterator[None]:
    with patch('django.utils.timezone.localdate', return_value=date(2026, 12, 7)):
        yield


def create(client: Client, member: HouseholdMember, payload: Payload) -> str:
    client.force_login(member.user)
    response = post(client, payload, household_url(member.household))
    assert response.status_code == 201, response.content
    return f'{household_url(member.household)}/{response.json()["id"]}'


@pytest.mark.parametrize('role', [Role.OWNER, Role.ADMIN, Role.MEMBER])
def test_who_adds_the_expense_paid_it_by_default(client: Client, team: Team, payload: Payload, role: Role) -> None:
    body = client.get(create(client, team[role], payload)).json()

    assert body['paid_by'] == {'id': str(team[role].user_id), 'name': role.label}
    assert body['is_mine'] and body['can_edit']


def test_a_viewer_only_looks(client: Client, casa: Household, team: Team, payload: Payload) -> None:
    url = create(client, team[Role.MEMBER], payload)
    client.force_login(team[Role.VIEWER].user)

    assert client.get(url).json()['can_edit'] is False
    assert post(client, payload, household_url(casa)).status_code == 403
    assert patch_expense(client, url, payload).status_code == 403
    assert client.delete(url).status_code == 403
    # Igual para un gasto que no existe: el rol se decide antes de buscar.
    assert client.delete(f'{household_url(casa)}/{uuid.uuid4()}').status_code == 403


@pytest.mark.parametrize(('role', 'allowed'), [(Role.OWNER, True), (Role.ADMIN, True), (Role.MEMBER, False)])
def test_who_can_change_what_somebody_else_added(
    client: Client, casa: Household, team: Team, payload: Payload, role: Role, allowed: bool
) -> None:
    author = add_member(casa, 'otro@example.com', Role.MEMBER)
    url = create(client, author, payload)
    client.force_login(team[role].user)

    assert client.get(url).json()['can_edit'] is allowed
    assert patch_expense(client, url, payload | {'note': 'Coto'}).status_code == (200 if allowed else 403)
    assert client.delete(url).status_code == (204 if allowed else 403)


def test_a_viewer_who_used_to_add_expenses_cannot_change_them(client: Client, team: Team, payload: Payload) -> None:
    url = create(client, team[Role.MEMBER], payload)
    HouseholdMember.objects.filter(id=team[Role.MEMBER].id).update(role=Role.VIEWER)

    assert client.get(url).json()['can_edit'] is False
    assert client.delete(url).status_code == 403


def test_every_member_sees_the_payment_method(client: Client, team: Team, payload: Payload) -> None:
    author = team[Role.MEMBER]
    visa = PaymentMethod.objects.create(owner=author.user, kind='credit_card', name='Visa')
    url = create(client, author, payload | {'payment_method_id': str(visa.id)})
    client.force_login(team[Role.VIEWER].user)

    assert client.get(url).json()['payment_method']['name'] == 'Visa'


def test_an_admin_edits_without_touching_the_payment_method(client: Client, team: Team, payload: Payload) -> None:
    author = team[Role.MEMBER]
    visa = PaymentMethod.objects.create(owner=author.user, kind='credit_card', name='Visa')
    with_visa = payload | {'payment_method_id': str(visa.id), 'installments': 3}
    url = create(client, author, with_visa)
    admin = team[Role.ADMIN].user
    client.force_login(admin)

    body = patch_expense(client, url, with_visa | {'note': 'Coto'}).json()
    assert (body['note'], body['payment_method']['name'], body['installments']) == ('Coto', 'Visa', 3)

    # El medio es siempre de quien cargó el gasto: no se cambia por uno propio.
    own = PaymentMethod.objects.create(owner=admin, kind='account', name='Cuenta')
    assert error_field(patch_expense(client, url, payload | {'payment_method_id': str(own.id)})) == 'payment_method_id'


def test_another_payer_means_no_payment_method(client: Client, casa: Household, team: Team, payload: Payload) -> None:
    me, other = team[Role.MEMBER], team[Role.ADMIN]
    account = PaymentMethod.objects.create(owner=me.user, kind='account', name='Cuenta')
    by_other = payload | {'paid_by_id': str(other.user_id)}
    client.force_login(me.user)

    rejected = post(client, by_other | {'payment_method_id': str(account.id)}, household_url(casa))

    assert error_field(rejected) == 'payment_method_id'
    assert client.get(create(client, me, by_other)).json()['paid_by']['id'] == str(other.user_id)


def test_the_payer_has_to_be_an_active_member(client: Client, casa: Household, team: Team, payload: Payload) -> None:
    pending = add_member(casa, 'nora@example.com', Role.MEMBER, MemberStatus.PENDING)
    client.force_login(team[Role.MEMBER].user)

    for user_id in (pending.user_id, uuid.uuid4()):
        response = post(client, payload | {'paid_by_id': str(user_id)}, household_url(casa))
        assert error_field(response) == 'paid_by_id'


def test_the_expense_stays_when_the_payer_leaves(client: Client, team: Team, payload: Payload) -> None:
    payer = team[Role.MEMBER]
    url = create(client, payer, payload)
    payer.delete()
    client.force_login(team[Role.OWNER].user)

    kept = patch_expense(client, url, payload | {'note': 'Coto', 'paid_by_id': str(payer.user_id)})

    assert kept.status_code == 200
    assert kept.json()['paid_by']['id'] == str(payer.user_id)


def test_deleting_the_household_deletes_its_expenses(
    client: Client, casa: Household, team: Team, payload: Payload
) -> None:
    owner = team[Role.OWNER]
    account = PaymentMethod.objects.create(owner=owner.user, kind='account', name='Cuenta')
    create(client, owner, payload | {'payment_method_id': str(account.id)})

    assert client.delete(f'/api/households/{casa.id}').status_code == 204
    assert not Expense.objects.exists()
    assert PaymentMethod.objects.filter(id=account.id).exists()
