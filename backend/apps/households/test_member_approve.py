import uuid
from datetime import timedelta

import pytest
from django.test import Client
from django.utils import timezone

from apps.users.models import User

from .conftest import add_member
from .invites import create_invite
from .models import Household, HouseholdMember, MemberStatus, Role
from .test_member_role import member_url
from .test_spaces import household_url


def approve(client: Client, household: Household, member: HouseholdMember | str):
    return client.post(f'{member_url(household, member)}/approve')


@pytest.fixture
def team(casa: Household) -> dict[Role, HouseholdMember]:
    return {role: add_member(casa, f'{role}@example.com', role) for role in Role}


@pytest.fixture
def pending(casa: Household) -> HouseholdMember:
    member = add_member(casa, 'pendiente@example.com', Role.MEMBER, MemberStatus.PENDING)
    HouseholdMember.objects.filter(id=member.id).update(joined_at=timezone.now() - timedelta(days=1))
    member.refresh_from_db()
    return member


@pytest.mark.django_db
def test_the_owner_approves_and_the_person_gets_in(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], pending: HouseholdMember
) -> None:
    old_joined_at = pending.joined_at
    client.force_login(team[Role.OWNER].user)

    response = approve(client, casa, pending)

    assert response.status_code == 200
    assert (response.json()['status'], response.json()['role']) == ('active', 'member')
    pending.refresh_from_db()
    assert (pending.status, pending.role) == (MemberStatus.ACTIVE, Role.MEMBER)
    assert pending.joined_at > old_joined_at
    client.force_login(pending.user)
    assert client.get(household_url(casa)).json()['role'] == 'member'
    assert client.get('/api/households').json()[0]['member_count'] == len(Role) + 1


@pytest.mark.django_db
@pytest.mark.parametrize('actor', [Role.ADMIN, Role.MEMBER, Role.VIEWER])
def test_only_the_owner_approves(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], pending: HouseholdMember, actor: Role
) -> None:
    client.force_login(team[actor].user)

    assert approve(client, casa, pending).status_code == 403
    assert approve(client, casa, str(uuid.uuid4())).status_code == 403
    pending.refresh_from_db()
    assert pending.status == MemberStatus.PENDING


@pytest.mark.django_db
def test_approving_twice_is_409(client: Client, casa: Household, team: dict[Role, HouseholdMember], pending: HouseholdMember) -> None:
    client.force_login(team[Role.OWNER].user)
    assert approve(client, casa, pending).status_code == 200
    joined_at = HouseholdMember.objects.get(id=pending.id).joined_at

    assert approve(client, casa, pending).status_code == 409
    assert approve(client, casa, team[Role.VIEWER]).status_code == 409
    assert HouseholdMember.objects.get(id=pending.id).joined_at == joined_at


@pytest.mark.django_db
def test_an_unknown_or_foreign_member_is_404_for_the_owner(
    client: Client, casa: Household, team: dict[Role, HouseholdMember]
) -> None:
    foreign = add_member(Household.objects.create(name='Campo'), 'ajeno@example.com', Role.MEMBER, MemberStatus.PENDING)
    client.force_login(team[Role.OWNER].user)

    assert approve(client, casa, foreign).status_code == 404
    assert approve(client, casa, str(uuid.uuid4())).status_code == 404
    foreign.refresh_from_db()
    assert foreign.status == MemberStatus.PENDING


@pytest.mark.django_db
def test_a_rejected_person_can_return_with_a_new_invite(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], pending: HouseholdMember
) -> None:
    client.force_login(team[Role.OWNER].user)
    assert client.delete(member_url(casa, pending)).status_code == 204
    _, token = create_invite(casa, Role.VIEWER, team[Role.OWNER].user)
    client.force_login(pending.user)

    assert client.post(f'/api/invites/{token}/accept').status_code == 200

    again = HouseholdMember.objects.get(household=casa, user=pending.user)
    assert (again.role, again.status) == (Role.VIEWER, MemberStatus.PENDING)


@pytest.mark.django_db
def test_a_stranger_gets_404(client: Client, casa: Household, pending: HouseholdMember) -> None:
    client.force_login(User.objects.create_user('ajeno@example.com'))

    assert approve(client, casa, pending).status_code == 404


@pytest.mark.django_db
def test_approving_requires_a_session(client: Client, casa: Household, pending: HouseholdMember) -> None:
    assert approve(client, casa, pending).status_code == 401


@pytest.mark.django_db
def test_approving_requires_a_csrf_token(casa: Household, team: dict[Role, HouseholdMember], pending: HouseholdMember) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(team[Role.OWNER].user)

    assert approve(client, casa, pending).status_code == 403
    pending.refresh_from_db()
    assert pending.status == MemberStatus.PENDING
