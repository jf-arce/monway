import pytest
from django.test import Client

from apps.users.models import User

from .models import Household, HouseholdMember, MemberStatus, Role
from .test_spaces import household_url


def household_with(role: Role) -> tuple[Household, User]:
    household = Household.objects.create(name='Casa', color='#FF8800')
    HouseholdMember.objects.create(
        household=household, user=User.objects.create_user('dueno@example.com'), role=Role.OWNER
    )
    user = User.objects.create_user(f'{role}@example.com')
    if role != Role.OWNER:
        HouseholdMember.objects.create(household=household, user=user, role=role)
    else:
        user = household.members.get().user
    return household, user


def patch(client: Client, household: Household, payload: dict[str, str]):
    return client.patch(household_url(household), payload, content_type='application/json')


@pytest.mark.django_db
@pytest.mark.parametrize('role', [Role.OWNER, Role.ADMIN])
def test_owner_and_admin_edit_the_household(client: Client, role: Role) -> None:
    household, user = household_with(role)
    client.force_login(user)

    response = patch(client, household, {'name': '  Campo  ', 'color': '#112233'})

    assert response.status_code == 200
    assert response.json() == {
        'id': str(household.id),
        'name': 'Campo',
        'color': '#112233',
        'role': role,
        'member_count': 1 if role == Role.OWNER else 2,
    }
    household.refresh_from_db()
    assert (household.name, household.color) == ('Campo', '#112233')


@pytest.mark.django_db
@pytest.mark.parametrize('role', [Role.MEMBER, Role.VIEWER])
def test_member_and_viewer_cannot_edit(client: Client, role: Role) -> None:
    household, user = household_with(role)
    client.force_login(user)

    response = patch(client, household, {'name': 'Campo', 'color': '#112233'})

    assert response.status_code == 403
    household.refresh_from_db()
    assert (household.name, household.color) == ('Casa', '#FF8800')


@pytest.mark.django_db
@pytest.mark.parametrize(
    'payload',
    [
        {},
        {'name': 'Campo'},
        {'color': '#112233'},
        {'name': '', 'color': '#112233'},
        {'name': '   ', 'color': '#112233'},
        {'name': 'x' * 81, 'color': '#112233'},
        {'name': 'Campo', 'color': 'verde'},
        {'name': 'Campo', 'color': '#12345'},
    ],
)
def test_rejects_an_invalid_edit(client: Client, payload: dict[str, str]) -> None:
    household, user = household_with(Role.OWNER)
    client.force_login(user)

    response = patch(client, household, payload)

    assert response.status_code == 422
    household.refresh_from_db()
    assert (household.name, household.color) == ('Casa', '#FF8800')


@pytest.mark.django_db
def test_member_count_ignores_pending_members(client: Client) -> None:
    household, user = household_with(Role.OWNER)
    HouseholdMember.objects.create(
        household=household,
        user=User.objects.create_user('pendiente@example.com'),
        status=MemberStatus.PENDING,
    )
    client.force_login(user)

    assert patch(client, household, {'name': 'Casa', 'color': '#FF8800'}).json()['member_count'] == 1


@pytest.mark.django_db
def test_a_stranger_cannot_edit(client: Client) -> None:
    household, _ = household_with(Role.OWNER)
    client.force_login(User.objects.create_user('ajeno@example.com'))

    assert patch(client, household, {'name': 'Campo', 'color': '#112233'}).status_code == 404
    household.refresh_from_db()
    assert household.name == 'Casa'


@pytest.mark.django_db
def test_editing_requires_a_session(client: Client) -> None:
    household, _ = household_with(Role.OWNER)

    assert patch(client, household, {'name': 'Campo', 'color': '#112233'}).status_code == 401


@pytest.mark.django_db
def test_editing_requires_a_csrf_token() -> None:
    household, user = household_with(Role.OWNER)
    client = Client(enforce_csrf_checks=True)
    client.force_login(user)

    assert patch(client, household, {'name': 'Campo', 'color': '#112233'}).status_code == 403
    household.refresh_from_db()
    assert household.name == 'Casa'
