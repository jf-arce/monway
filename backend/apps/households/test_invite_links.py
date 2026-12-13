from datetime import datetime, timedelta
from unittest.mock import patch

import pytest
from django.test import Client

from apps.users.models import User

from .conftest import add_member
from .invites import create_invite
from .models import Household, HouseholdInvite, HouseholdMember, MemberStatus, Role
from .test_spaces import household_url


def preview_url(token: str) -> str:
    return f'/api/invites/{token}'


def accept(client: Client, token: str):
    return client.post(f'{preview_url(token)}/accept')


@pytest.fixture
def owner(casa: Household) -> User:
    return add_member(casa, 'dueno@example.com', Role.OWNER, first_name='Ana', last_name='Paz').user


@pytest.fixture
def invite(casa: Household, owner: User) -> tuple[HouseholdInvite, str]:
    return create_invite(casa, Role.MEMBER, owner)


@pytest.fixture
def newcomer() -> User:
    return User.objects.create_user('nuevo@example.com', first_name='Nico')


@pytest.mark.django_db
def test_an_anonymous_visitor_sees_only_the_invitation(client: Client, invite: tuple[HouseholdInvite, str]) -> None:
    response = client.get(preview_url(invite[1]))

    assert response.status_code == 200
    body = response.json()
    expires_at = datetime.fromisoformat(body.pop('expires_at'))
    assert abs(expires_at - invite[0].expires_at) < timedelta(seconds=1)
    assert body == {
        'household_id': None,
        'household_name': 'Casa',
        'household_color': '#3DDC84',
        'role': 'member',
        'invited_by': 'Ana',
        'status': 'open',
    }


@pytest.mark.django_db
def test_an_unknown_token_is_404(client: Client) -> None:
    assert client.get(preview_url('no-existe')).status_code == 404
    assert accept(client, 'no-existe').status_code == 401


@pytest.mark.django_db
def test_an_unknown_token_is_404_with_a_session(client: Client, newcomer: User) -> None:
    client.force_login(newcomer)

    assert accept(client, 'no-existe').status_code == 404


@pytest.mark.django_db
def test_accepting_creates_a_pending_member_with_the_invite_role(
    client: Client, casa: Household, invite: tuple[HouseholdInvite, str], newcomer: User
) -> None:
    client.force_login(newcomer)

    response = accept(client, invite[1])

    assert response.status_code == 200
    assert response.json()['status'] == 'pending'
    member = HouseholdMember.objects.get(household=casa, user=newcomer)
    assert (member.role, member.status) == (Role.MEMBER, MemberStatus.PENDING)
    used = HouseholdInvite.objects.get(id=invite[0].id)
    assert used.used_by == newcomer
    assert used.used_at is not None


@pytest.mark.django_db
def test_a_pending_member_has_no_access_to_the_household(
    client: Client, casa: Household, invite: tuple[HouseholdInvite, str], newcomer: User
) -> None:
    client.force_login(newcomer)
    accept(client, invite[1])

    assert client.get(household_url(casa)).status_code == 404
    assert client.get(f'{household_url(casa)}/members').status_code == 404
    assert client.get('/api/households').json() == []


@pytest.mark.django_db
def test_the_invite_works_once(client: Client, invite: tuple[HouseholdInvite, str], newcomer: User) -> None:
    other = User.objects.create_user('otro@example.com')
    client.force_login(newcomer)
    assert accept(client, invite[1]).status_code == 200
    client.force_login(other)

    assert accept(client, invite[1]).status_code == 410
    assert HouseholdMember.objects.filter(user=other).count() == 0


@pytest.mark.django_db
def test_the_48_hours_run_until_the_second_before_expiring(
    client: Client, invite: tuple[HouseholdInvite, str], newcomer: User
) -> None:
    client.force_login(newcomer)
    just_before = invite[0].expires_at - timedelta(seconds=1)

    with patch('django.utils.timezone.now', return_value=just_before):
        assert client.get(preview_url(invite[1])).status_code == 200
        assert accept(client, invite[1]).status_code == 200


@pytest.mark.django_db
@pytest.mark.parametrize('delta', [timedelta(0), timedelta(seconds=1)])
def test_an_expired_invite_is_410_and_is_not_spent(
    client: Client, invite: tuple[HouseholdInvite, str], newcomer: User, delta: timedelta
) -> None:
    client.force_login(newcomer)
    later = invite[0].expires_at + delta

    with patch('django.utils.timezone.now', return_value=later):
        assert client.get(preview_url(invite[1])).status_code == 410
        assert accept(client, invite[1]).status_code == 410

    assert not HouseholdMember.objects.filter(user=newcomer).exists()
    assert HouseholdInvite.objects.get(id=invite[0].id).used_at is None


@pytest.mark.django_db
def test_a_revoked_invite_is_404(client: Client, invite: tuple[HouseholdInvite, str], newcomer: User) -> None:
    invite[0].delete()
    client.force_login(newcomer)

    assert client.get(preview_url(invite[1])).status_code == 404
    assert accept(client, invite[1]).status_code == 404


@pytest.mark.django_db
def test_accepting_requires_a_session(client: Client, invite: tuple[HouseholdInvite, str]) -> None:
    assert accept(client, invite[1]).status_code == 401
    assert HouseholdInvite.objects.get(id=invite[0].id).used_at is None


@pytest.mark.django_db
def test_accepting_requires_a_csrf_token(invite: tuple[HouseholdInvite, str], newcomer: User) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(newcomer)

    assert accept(client, invite[1]).status_code == 403
    assert HouseholdInvite.objects.get(id=invite[0].id).used_at is None


@pytest.mark.django_db
def test_an_active_member_gets_409_and_the_invite_is_not_spent(
    client: Client, invite: tuple[HouseholdInvite, str], owner: User
) -> None:
    client.force_login(owner)

    body = client.get(preview_url(invite[1])).json()
    assert (body['status'], body['household_id']) == ('member', str(invite[0].household_id))
    assert accept(client, invite[1]).status_code == 409
    assert HouseholdInvite.objects.get(id=invite[0].id).used_at is None


@pytest.mark.django_db
def test_a_pending_member_gets_409_and_sees_the_pending_state(
    client: Client, casa: Household, invite: tuple[HouseholdInvite, str], owner: User
) -> None:
    waiting = add_member(casa, 'espera@example.com', Role.MEMBER, MemberStatus.PENDING).user
    client.force_login(waiting)

    assert client.get(preview_url(invite[1])).json()['status'] == 'pending'
    assert accept(client, invite[1]).status_code == 409
    assert HouseholdInvite.objects.get(id=invite[0].id).used_at is None


@pytest.mark.django_db
def test_the_one_who_used_the_invite_keeps_seeing_it_but_a_stranger_does_not(
    client: Client, invite: tuple[HouseholdInvite, str], newcomer: User
) -> None:
    client.force_login(newcomer)
    accept(client, invite[1])

    assert client.get(preview_url(invite[1])).json()['status'] == 'pending'
    client.logout()
    assert client.get(preview_url(invite[1])).status_code == 410
    client.force_login(User.objects.create_user('curioso@example.com'))
    assert client.get(preview_url(invite[1])).status_code == 410


@pytest.mark.django_db
def test_another_member_with_the_link_does_not_see_a_used_invite(
    client: Client, casa: Household, invite: tuple[HouseholdInvite, str], owner: User, newcomer: User
) -> None:
    client.force_login(newcomer)
    accept(client, invite[1])
    client.force_login(owner)

    assert client.get(preview_url(invite[1])).status_code == 410


@pytest.mark.django_db
def test_after_a_rejection_the_old_link_is_dead(
    client: Client, casa: Household, invite: tuple[HouseholdInvite, str], newcomer: User
) -> None:
    client.force_login(newcomer)
    accept(client, invite[1])
    HouseholdMember.objects.filter(user=newcomer).delete()

    assert accept(client, invite[1]).status_code == 410
    assert not HouseholdMember.objects.filter(user=newcomer).exists()


@pytest.mark.django_db
def test_the_preview_without_inviter_still_works(client: Client, casa: Household, owner: User) -> None:
    invite, token = create_invite(casa, Role.VIEWER, owner)
    owner.delete()

    response = client.get(preview_url(token))

    assert response.status_code == 200
    assert response.json()['invited_by'] is None
    assert response.json()['role'] == 'viewer'
    assert HouseholdInvite.objects.filter(id=invite.id).exists()
