import uuid
from datetime import timedelta

import pytest
from django.test import Client
from django.utils import timezone

from .conftest import add_member
from .invites import create_invite, hash_token
from .models import Household, HouseholdInvite, HouseholdMember, Role
from .test_spaces import household_url


def invites_url(household: Household) -> str:
    return f'{household_url(household)}/invites'


def create(client: Client, household: Household, role: str):
    return client.post(invites_url(household), {'role': role}, content_type='application/json')


@pytest.fixture
def team(casa: Household) -> dict[Role, HouseholdMember]:
    return {role: add_member(casa, f'{role}@example.com', role, first_name=role.label) for role in Role}


@pytest.mark.django_db
@pytest.mark.parametrize(
    ('actor', 'granted'),
    [
        (Role.OWNER, 'admin'),
        (Role.OWNER, 'member'),
        (Role.OWNER, 'viewer'),
        (Role.ADMIN, 'member'),
        (Role.ADMIN, 'viewer'),
    ],
)
def test_who_can_give_each_role(client: Client, casa: Household, team: dict[Role, HouseholdMember], actor: Role, granted: str) -> None:
    client.force_login(team[actor].user)

    response = create(client, casa, granted)

    assert response.status_code == 201
    body = response.json()
    assert body['role'] == granted
    invite = HouseholdInvite.objects.get(id=body['id'])
    assert invite.token_hash == hash_token(body['token'])
    assert invite.created_by == team[actor].user
    assert invite.household == casa
    assert body['created_by'] == actor.label


@pytest.mark.django_db
def test_an_admin_cannot_invite_another_admin(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.ADMIN].user)

    assert create(client, casa, 'admin').status_code == 403
    assert not HouseholdInvite.objects.exists()


@pytest.mark.django_db
@pytest.mark.parametrize('actor', [Role.MEMBER, Role.VIEWER])
def test_member_and_viewer_cannot_invite_or_see_invites(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], actor: Role
) -> None:
    invite, _ = create_invite(casa, Role.MEMBER, team[Role.OWNER].user)
    client.force_login(team[actor].user)

    assert create(client, casa, 'viewer').status_code == 403
    assert client.get(invites_url(casa)).status_code == 403
    assert client.delete(f'{invites_url(casa)}/{invite.id}').status_code == 403
    assert client.delete(f'{invites_url(casa)}/{uuid.uuid4()}').status_code == 403
    assert HouseholdInvite.objects.filter(id=invite.id).exists()


@pytest.mark.django_db
@pytest.mark.parametrize('role', ['owner', 'dueno', ''])
def test_the_owner_role_cannot_be_invited(client: Client, casa: Household, team: dict[Role, HouseholdMember], role: str) -> None:
    client.force_login(team[Role.OWNER].user)

    assert create(client, casa, role).status_code == 422
    assert not HouseholdInvite.objects.exists()


@pytest.mark.django_db
def test_the_token_only_appears_when_creating(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)
    created = create(client, casa, 'member').json()

    listed = client.get(invites_url(casa)).json()

    assert [i['id'] for i in listed] == [created['id']]
    assert 'token' not in listed[0] and 'token_hash' not in listed[0]
    assert created['token'] not in str(listed)


@pytest.mark.django_db
@pytest.mark.parametrize('actor', [Role.OWNER, Role.ADMIN])
def test_owner_and_admin_list_the_open_invites_only(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], actor: Role
) -> None:
    owner = team[Role.OWNER].user
    open_invite, _ = create_invite(casa, Role.MEMBER, owner)
    expired, _ = create_invite(casa, Role.MEMBER, owner)
    HouseholdInvite.objects.filter(id=expired.id).update(expires_at=timezone.now() - timedelta(seconds=1))
    used, _ = create_invite(casa, Role.MEMBER, owner)
    HouseholdInvite.objects.filter(id=used.id).update(used_at=timezone.now(), used_by=team[Role.VIEWER].user)
    client.force_login(team[actor].user)

    listed = client.get(invites_url(casa)).json()

    assert [i['id'] for i in listed] == [str(open_invite.id)]
    assert listed[0]['created_by'] == 'Dueño'


@pytest.mark.django_db
def test_invites_do_not_cross_households(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    campo = Household.objects.create(name='Campo')
    other_owner = add_member(campo, 'otro@example.com', Role.OWNER)
    foreign, _ = create_invite(campo, Role.MEMBER, other_owner.user)
    client.force_login(team[Role.OWNER].user)

    assert client.get(invites_url(casa)).json() == []
    assert client.delete(f'{invites_url(casa)}/{foreign.id}').status_code == 404
    assert HouseholdInvite.objects.filter(id=foreign.id).exists()


@pytest.mark.django_db
@pytest.mark.parametrize('actor', [Role.OWNER, Role.ADMIN])
def test_owner_and_admin_revoke_an_open_invite(client: Client, casa: Household, team: dict[Role, HouseholdMember], actor: Role) -> None:
    invite, _ = create_invite(casa, Role.MEMBER, team[Role.ADMIN].user)
    client.force_login(team[actor].user)

    assert client.delete(f'{invites_url(casa)}/{invite.id}').status_code == 204
    assert not HouseholdInvite.objects.filter(id=invite.id).exists()


@pytest.mark.django_db
def test_a_used_invite_cannot_be_revoked(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    invite, _ = create_invite(casa, Role.MEMBER, team[Role.OWNER].user)
    HouseholdInvite.objects.filter(id=invite.id).update(used_at=timezone.now())
    client.force_login(team[Role.OWNER].user)

    assert client.delete(f'{invites_url(casa)}/{invite.id}').status_code == 404
    assert HouseholdInvite.objects.filter(id=invite.id).exists()


@pytest.mark.django_db
def test_revoking_an_unknown_invite_is_404(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)

    assert client.delete(f'{invites_url(casa)}/{uuid.uuid4()}').status_code == 404


@pytest.mark.django_db
def test_a_stranger_gets_404(client: Client, casa: Household) -> None:
    client.force_login(add_member(Household.objects.create(name='Campo'), 'ajeno@example.com', Role.OWNER).user)

    assert client.get(invites_url(casa)).status_code == 404
    assert create(client, casa, 'member').status_code == 404


@pytest.mark.django_db
def test_requires_a_session(client: Client, casa: Household) -> None:
    assert client.get(invites_url(casa)).status_code == 401
    assert create(client, casa, 'member').status_code == 401


@pytest.mark.django_db
def test_writes_require_a_csrf_token(casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(team[Role.OWNER].user)

    assert create(client, casa, 'member').status_code == 403
    assert not HouseholdInvite.objects.exists()
