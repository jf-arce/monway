import uuid
from unittest.mock import patch

import pytest
from django.test import Client

from .conftest import add_member
from .models import Household, HouseholdMember, MemberStatus, Role
from .test_spaces import household_url


@pytest.fixture
def team(casa: Household) -> dict[Role, HouseholdMember]:
    return {role: add_member(casa, f'{role}@example.com', role) for role in Role}


def transfer(client: Client, household: Household, member: HouseholdMember | str):
    member_id = member.id if isinstance(member, HouseholdMember) else member
    return client.post(f'{household_url(household)}/transfer', {'member_id': str(member_id)}, content_type='application/json')


def roles_of(household: Household) -> dict[str, Role]:
    return {m.user.email: Role(m.role) for m in household.members.select_related('user')}


@pytest.mark.django_db
def test_the_owner_swaps_places_with_an_admin(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.OWNER].user)

    assert transfer(client, casa, team[Role.ADMIN]).status_code == 204

    assert roles_of(casa) == {
        'owner@example.com': Role.ADMIN,
        'admin@example.com': Role.OWNER,
        'member@example.com': Role.MEMBER,
        'viewer@example.com': Role.VIEWER,
    }
    assert client.get(household_url(casa)).json()['role'] == 'admin'


@pytest.mark.django_db
@pytest.mark.parametrize('target', [Role.MEMBER, Role.VIEWER, Role.OWNER])
def test_it_only_goes_to_an_admin(client: Client, casa: Household, team: dict[Role, HouseholdMember], target: Role) -> None:
    client.force_login(team[Role.OWNER].user)
    before = roles_of(casa)

    assert transfer(client, casa, team[target]).status_code == 409
    assert roles_of(casa) == before


@pytest.mark.django_db
def test_it_does_not_go_to_a_pending_admin(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    pending = add_member(casa, 'pendiente@example.com', Role.ADMIN, MemberStatus.PENDING)
    client.force_login(team[Role.OWNER].user)

    assert transfer(client, casa, pending).status_code == 409
    pending.refresh_from_db()
    assert pending.role == Role.ADMIN
    team[Role.OWNER].refresh_from_db()
    assert team[Role.OWNER].role == Role.OWNER


@pytest.mark.django_db
def test_an_unknown_target_is_404_for_the_owner(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    ajeno = add_member(Household.objects.create(name='Campo'), 'ajeno@example.com', Role.ADMIN)
    client.force_login(team[Role.OWNER].user)

    assert transfer(client, casa, uuid.uuid4().hex).status_code == 404
    assert transfer(client, casa, ajeno).status_code == 404
    assert roles_of(casa)['owner@example.com'] == Role.OWNER


@pytest.mark.django_db
@pytest.mark.parametrize('actor', [Role.ADMIN, Role.MEMBER, Role.VIEWER])
def test_only_the_owner_transfers(client: Client, casa: Household, team: dict[Role, HouseholdMember], actor: Role) -> None:
    client.force_login(team[actor].user)
    before = roles_of(casa)

    assert transfer(client, casa, team[Role.ADMIN]).status_code == 403
    assert transfer(client, casa, uuid.uuid4().hex).status_code == 403
    assert roles_of(casa) == before


@pytest.mark.django_db
def test_a_failure_halfway_leaves_the_household_with_its_owner(
    casa: Household, team: dict[Role, HouseholdMember]
) -> None:
    client = Client(raise_request_exception=False)
    client.force_login(team[Role.OWNER].user)
    before = roles_of(casa)
    original_save = HouseholdMember.save

    def fail_on_promotion(self: HouseholdMember, update_fields: list[str] | None = None) -> None:
        if self.role == Role.OWNER:
            raise RuntimeError('falla a mitad de camino')
        original_save(self, update_fields=update_fields)

    with patch.object(HouseholdMember, 'save', fail_on_promotion):
        assert transfer(client, casa, team[Role.ADMIN]).status_code == 500

    assert roles_of(casa) == before
    assert HouseholdMember.objects.filter(household=casa, role=Role.OWNER).count() == 1


@pytest.mark.django_db
def test_a_second_transfer_with_the_old_session_is_refused(
    client: Client, casa: Household, team: dict[Role, HouseholdMember]
) -> None:
    other_admin = add_member(casa, 'admin2@example.com', Role.ADMIN)
    client.force_login(team[Role.OWNER].user)
    assert transfer(client, casa, team[Role.ADMIN]).status_code == 204

    assert transfer(client, casa, other_admin).status_code == 403
    assert roles_of(casa)['admin@example.com'] == Role.OWNER


@pytest.mark.django_db
def test_transferring_requires_a_session(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    assert transfer(client, casa, team[Role.ADMIN]).status_code == 401


@pytest.mark.django_db
def test_transferring_requires_a_csrf_token(casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(team[Role.OWNER].user)

    assert transfer(client, casa, team[Role.ADMIN]).status_code == 403
    assert roles_of(casa)['owner@example.com'] == Role.OWNER
