import pytest
from django.http import Http404
from django.test import Client
from ninja.errors import HttpError

from .conftest import add_member
from .models import Household, HouseholdMember, Role
from .permissions import Space, lock_actor
from .test_member_role import member_url
from .test_spaces import household_url


@pytest.mark.django_db
def test_a_role_read_before_a_transfer_does_not_authorize_afterwards(casa: Household) -> None:
    owner = add_member(casa, 'dueno@example.com', Role.OWNER)
    stale = Space(user=owner.user, household=casa, role=Role.OWNER, member_id=owner.id)
    # La transferencia terminó después de que el pedido leyó su rol
    HouseholdMember.objects.filter(id=owner.id).update(role=Role.ADMIN)

    with pytest.raises(HttpError) as error:
        lock_actor(stale, Role.OWNER)

    assert error.value.status_code == 403
    lock_actor(stale, Role.ADMIN)


@pytest.mark.django_db
def test_a_removed_actor_is_404(casa: Household) -> None:
    owner = add_member(casa, 'dueno@example.com', Role.OWNER)
    stale = Space(user=owner.user, household=casa, role=Role.OWNER, member_id=owner.id)
    owner.delete()

    with pytest.raises(Http404):
        lock_actor(stale, Role.OWNER)


@pytest.mark.django_db
def test_the_normal_flow_still_works_after_locking(client: Client, casa: Household) -> None:
    owner = add_member(casa, 'dueno@example.com', Role.OWNER)
    viewer = add_member(casa, 'lector@example.com', Role.VIEWER)
    client.force_login(owner.user)

    assert client.patch(member_url(casa, viewer), {'role': 'member'}, content_type='application/json').status_code == 200
    assert client.get(household_url(casa)).status_code == 200
