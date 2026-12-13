import uuid

import pytest
from django.test import Client

from apps.users.models import User

from .conftest import add_member
from .models import Household, HouseholdMember, MemberStatus, Role
from .test_member_role import member_url
from .test_spaces import household_url


@pytest.fixture
def team(casa: Household) -> dict[Role, HouseholdMember]:
    return {role: add_member(casa, f'{role}@example.com', role) for role in Role}


def remove(client: Client, household: Household, member: HouseholdMember | str):
    return client.delete(member_url(household, member))


@pytest.mark.django_db
@pytest.mark.parametrize('target', [Role.ADMIN, Role.MEMBER, Role.VIEWER])
def test_the_owner_removes_anyone_else(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], target: Role
) -> None:
    client.force_login(team[Role.OWNER].user)

    response = remove(client, casa, team[target])

    assert response.status_code == 204
    assert not HouseholdMember.objects.filter(id=team[target].id).exists()
    assert User.objects.filter(id=team[target].user_id).exists()


@pytest.mark.django_db
def test_a_removed_member_loses_access_right_away(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)
    remove(client, casa, team[Role.MEMBER])
    client.force_login(team[Role.MEMBER].user)

    assert client.get(household_url(casa)).status_code == 404
    assert client.get('/api/households').json() == []


@pytest.mark.django_db
def test_the_owner_rejects_a_pending_member(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    pending = add_member(casa, 'pendiente@example.com', Role.MEMBER, MemberStatus.PENDING)
    client.force_login(team[Role.OWNER].user)

    assert remove(client, casa, pending).status_code == 204
    assert not HouseholdMember.objects.filter(id=pending.id).exists()


@pytest.mark.django_db
@pytest.mark.parametrize('role', [Role.ADMIN, Role.MEMBER, Role.VIEWER])
def test_anyone_but_the_owner_can_leave(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], role: Role
) -> None:
    client.force_login(team[role].user)

    assert remove(client, casa, team[role]).status_code == 204
    assert not HouseholdMember.objects.filter(id=team[role].id).exists()
    assert client.get(household_url(casa)).status_code == 404
    assert HouseholdMember.objects.filter(household=casa).count() == len(Role) - 1


@pytest.mark.django_db
def test_the_owner_cannot_leave(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)

    assert remove(client, casa, team[Role.OWNER]).status_code == 409
    assert HouseholdMember.objects.filter(id=team[Role.OWNER].id).exists()


@pytest.mark.django_db
def test_the_owner_alone_cannot_leave(client: Client, casa: Household) -> None:
    owner = add_member(casa, 'dueno@example.com', Role.OWNER)
    client.force_login(owner.user)

    assert remove(client, casa, owner).status_code == 409
    assert HouseholdMember.objects.filter(household=casa).count() == 1


@pytest.mark.django_db
@pytest.mark.parametrize(
    ('actor', 'target'), [(a, t) for a in (Role.ADMIN, Role.MEMBER, Role.VIEWER) for t in Role if a != t]
)
def test_nobody_but_the_owner_removes_someone_else(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], actor: Role, target: Role
) -> None:
    client.force_login(team[actor].user)

    assert remove(client, casa, team[target]).status_code == 403
    assert HouseholdMember.objects.filter(id=team[target].id).exists()


@pytest.mark.django_db
def test_a_403_does_not_reveal_whether_an_id_exists(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    ajeno = add_member(Household.objects.create(name='Campo'), 'ajeno@example.com', Role.MEMBER)
    client.force_login(team[Role.ADMIN].user)

    existing = remove(client, casa, team[Role.VIEWER])
    other_household = remove(client, casa, ajeno)
    missing = remove(client, casa, str(uuid.uuid4()))

    assert existing.status_code == other_household.status_code == missing.status_code == 403
    assert existing.content == other_household.content == missing.content


@pytest.mark.django_db
def test_the_owner_gets_404_for_a_member_of_another_household(
    client: Client, casa: Household, team: dict[Role, HouseholdMember]
) -> None:
    ajeno = add_member(Household.objects.create(name='Campo'), 'ajeno@example.com', Role.MEMBER)
    client.force_login(team[Role.OWNER].user)

    assert remove(client, casa, ajeno).status_code == 404
    assert remove(client, casa, str(uuid.uuid4())).status_code == 404
    assert HouseholdMember.objects.filter(id=ajeno.id).exists()


@pytest.mark.django_db
def test_other_households_keep_their_members(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    campo = Household.objects.create(name='Campo')
    same_user = HouseholdMember.objects.create(household=campo, user=team[Role.MEMBER].user, role=Role.MEMBER)
    client.force_login(team[Role.MEMBER].user)

    assert remove(client, casa, team[Role.MEMBER]).status_code == 204
    assert HouseholdMember.objects.filter(id=same_user.id).exists()


@pytest.mark.django_db
def test_removing_requires_a_session(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    assert remove(client, casa, team[Role.MEMBER]).status_code == 401


@pytest.mark.django_db
def test_removing_requires_a_csrf_token(casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(team[Role.OWNER].user)

    assert remove(client, casa, team[Role.MEMBER]).status_code == 403
    assert HouseholdMember.objects.filter(id=team[Role.MEMBER].id).exists()
