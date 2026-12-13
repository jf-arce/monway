import uuid

import pytest
from django.test import Client

from .conftest import add_member
from .models import Household, HouseholdMember, MemberStatus, Role
from .test_spaces import household_url


def member_url(household: Household, member: HouseholdMember | str) -> str:
    member_id = member.id if isinstance(member, HouseholdMember) else member
    return f'{household_url(household)}/members/{member_id}'


def set_role(client: Client, household: Household, member: HouseholdMember | str, role: str):
    return client.patch(member_url(household, member), {'role': role}, content_type='application/json')


@pytest.fixture
def team(casa: Household) -> dict[Role, HouseholdMember]:
    return {role: add_member(casa, f'{role}@example.com', role) for role in Role}


@pytest.mark.django_db
def test_the_owner_changes_a_role(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)

    response = set_role(client, casa, team[Role.VIEWER], 'admin')

    assert response.status_code == 200
    body = response.json()
    assert (body['id'], body['role'], body['status']) == (str(team[Role.VIEWER].id), 'admin', 'active')
    team[Role.VIEWER].refresh_from_db()
    assert team[Role.VIEWER].role == Role.ADMIN


@pytest.mark.django_db
@pytest.mark.parametrize('current', [Role.ADMIN, Role.MEMBER, Role.VIEWER])
@pytest.mark.parametrize('new', ['admin', 'member', 'viewer'])
def test_the_owner_can_assign_any_role_but_owner(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], current: Role, new: str
) -> None:
    client.force_login(team[Role.OWNER].user)

    response = set_role(client, casa, team[current], new)

    assert response.status_code == 200
    team[current].refresh_from_db()
    assert team[current].role == new


@pytest.mark.django_db
def test_assigning_the_same_role_changes_nothing(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)

    response = set_role(client, casa, team[Role.MEMBER], 'member')

    assert response.status_code == 200
    assert response.json()['role'] == 'member'


@pytest.mark.django_db
@pytest.mark.parametrize('role', ['owner', 'dueno', ''])
def test_the_owner_role_cannot_be_assigned(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], role: str
) -> None:
    client.force_login(team[Role.OWNER].user)

    assert set_role(client, casa, team[Role.ADMIN], role).status_code == 422
    team[Role.ADMIN].refresh_from_db()
    assert team[Role.ADMIN].role == Role.ADMIN


@pytest.mark.django_db
def test_the_owner_cannot_change_their_own_role(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)

    assert set_role(client, casa, team[Role.OWNER], 'admin').status_code == 409
    team[Role.OWNER].refresh_from_db()
    assert team[Role.OWNER].role == Role.OWNER


@pytest.mark.django_db
def test_a_pending_member_must_be_approved_first(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    pending = add_member(casa, 'pendiente@example.com', Role.MEMBER, MemberStatus.PENDING)
    client.force_login(team[Role.OWNER].user)

    assert set_role(client, casa, pending, 'admin').status_code == 409
    pending.refresh_from_db()
    assert (pending.role, pending.status) == (Role.MEMBER, MemberStatus.PENDING)


@pytest.mark.django_db
@pytest.mark.parametrize('actor', [Role.ADMIN, Role.MEMBER, Role.VIEWER])
@pytest.mark.parametrize('target', list(Role))
def test_only_the_owner_changes_roles(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], actor: Role, target: Role
) -> None:
    client.force_login(team[actor].user)
    before = team[target].role

    assert set_role(client, casa, team[target], 'viewer' if before != 'viewer' else 'member').status_code == 403
    team[target].refresh_from_db()
    assert team[target].role == before


@pytest.mark.django_db
def test_an_admin_cannot_promote_themselves(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.ADMIN].user)

    assert set_role(client, casa, team[Role.ADMIN], 'admin').status_code == 403


@pytest.mark.django_db
def test_an_unknown_member_is_404_for_the_owner_and_403_for_the_rest(
    client: Client, casa: Household, team: dict[Role, HouseholdMember]
) -> None:
    ajeno = add_member(Household.objects.create(name='Campo'), 'ajeno@example.com', Role.MEMBER)
    missing = str(uuid.uuid4())

    client.force_login(team[Role.OWNER].user)
    assert set_role(client, casa, missing, 'member').status_code == 404
    assert set_role(client, casa, ajeno, 'admin').status_code == 404
    client.force_login(team[Role.ADMIN].user)
    assert set_role(client, casa, missing, 'member').status_code == 403
    assert set_role(client, casa, ajeno, 'admin').status_code == 403
    ajeno.refresh_from_db()
    assert ajeno.role == Role.MEMBER


@pytest.mark.django_db
def test_a_stranger_gets_404(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    outsider = add_member(Household.objects.create(name='Campo'), 'ajeno@example.com', Role.OWNER)
    client.force_login(outsider.user)

    assert set_role(client, casa, team[Role.VIEWER], 'admin').status_code == 404


@pytest.mark.django_db
def test_changing_a_role_requires_a_session(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    assert set_role(client, casa, team[Role.VIEWER], 'admin').status_code == 401


@pytest.mark.django_db
def test_changing_a_role_requires_a_csrf_token(casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(team[Role.OWNER].user)

    assert set_role(client, casa, team[Role.VIEWER], 'admin').status_code == 403
    team[Role.VIEWER].refresh_from_db()
    assert team[Role.VIEWER].role == Role.VIEWER


@pytest.mark.django_db
def test_a_new_role_applies_right_away(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)
    set_role(client, casa, team[Role.VIEWER], 'admin')
    client.force_login(team[Role.VIEWER].user)

    assert client.get(household_url(casa)).json()['role'] == 'admin'
