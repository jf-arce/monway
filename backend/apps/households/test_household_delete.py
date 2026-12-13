import pytest
from django.test import Client

from apps.users.models import User

from .conftest import add_member
from .models import Household, HouseholdMember, MemberStatus, Role
from .test_spaces import household_url


@pytest.mark.django_db
def test_owner_deletes_the_household_and_its_memberships(client: Client, casa: Household) -> None:
    owner = add_member(casa, 'dueno@example.com', Role.OWNER)
    pending = add_member(casa, 'pendiente@example.com', Role.MEMBER, MemberStatus.PENDING)
    other = Household.objects.create(name='Campo')
    other_membership = HouseholdMember.objects.create(household=other, user=owner.user, role=Role.OWNER)
    client.force_login(owner.user)

    response = client.delete(household_url(casa))

    assert response.status_code == 204
    assert response.content == b''
    assert not Household.objects.filter(pk=casa.pk).exists()
    assert not HouseholdMember.objects.filter(household_id=casa.pk).exists()
    assert User.objects.filter(pk__in=[owner.user_id, pending.user_id]).count() == 2
    assert Household.objects.filter(pk=other.pk).exists()
    assert HouseholdMember.objects.filter(pk=other_membership.pk).exists()


@pytest.mark.django_db
@pytest.mark.parametrize('role', [Role.ADMIN, Role.MEMBER, Role.VIEWER])
def test_only_the_owner_can_delete(client: Client, casa: Household, role: Role) -> None:
    add_member(casa, 'dueno@example.com', Role.OWNER)
    member = add_member(casa, f'{role}@example.com', role)
    client.force_login(member.user)

    assert client.delete(household_url(casa)).status_code == 403
    assert Household.objects.filter(pk=casa.pk).exists()


@pytest.mark.django_db
def test_a_stranger_cannot_delete(client: Client, casa: Household) -> None:
    add_member(casa, 'dueno@example.com', Role.OWNER)
    client.force_login(User.objects.create_user('ajeno@example.com'))

    assert client.delete(household_url(casa)).status_code == 404
    assert Household.objects.filter(pk=casa.pk).exists()


@pytest.mark.django_db
def test_deleting_requires_a_session(client: Client, casa: Household) -> None:
    add_member(casa, 'dueno@example.com', Role.OWNER)

    assert client.delete(household_url(casa)).status_code == 401
    assert Household.objects.filter(pk=casa.pk).exists()


@pytest.mark.django_db
def test_deleting_requires_a_csrf_token(casa: Household) -> None:
    owner = add_member(casa, 'dueno@example.com', Role.OWNER)
    client = Client(enforce_csrf_checks=True)
    client.force_login(owner.user)

    assert client.delete(household_url(casa)).status_code == 403
    assert Household.objects.filter(pk=casa.pk).exists()
