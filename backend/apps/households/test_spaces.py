import uuid

import pytest
from django.test import Client

from apps.users.models import User

from .models import Household, HouseholdMember, MemberStatus, Role

HOUSEHOLDS_URL = '/api/households'
PERSONAL_URL = '/api/personal'


def household_url(household: Household | str) -> str:
    household_id = household.id if isinstance(household, Household) else household
    return f'/api/households/{household_id}'


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def beto() -> User:
    return User.objects.create_user('beto@example.com')


@pytest.fixture
def casa(ana: User, beto: User) -> Household:
    casa = Household.objects.create(name='Casa', color='#FF8800')
    HouseholdMember.objects.create(household=casa, user=ana, role=Role.OWNER)
    HouseholdMember.objects.create(household=casa, user=beto, role=Role.VIEWER)
    return casa


@pytest.mark.django_db
def test_every_space_requires_a_session(client: Client, casa: Household) -> None:
    for url in (HOUSEHOLDS_URL, PERSONAL_URL, household_url(casa)):
        assert client.get(url).status_code == 401


@pytest.mark.django_db
def test_personal_needs_no_household(client: Client, ana: User) -> None:
    client.force_login(ana)

    response = client.get(PERSONAL_URL)

    assert response.status_code == 200
    assert response.json() == {'kind': 'personal', 'name': 'Personal', 'role': None}


@pytest.mark.django_db
def test_an_active_member_enters_the_household(client: Client, ana: User, casa: Household) -> None:
    client.force_login(ana)

    response = client.get(household_url(casa))

    assert response.status_code == 200
    assert response.json() == {'kind': 'household', 'name': 'Casa', 'role': 'owner'}


@pytest.mark.django_db
def test_the_role_depends_on_the_household(client: Client, beto: User, casa: Household) -> None:
    campo = Household.objects.create(name='Campo')
    HouseholdMember.objects.create(household=campo, user=beto, role=Role.ADMIN)
    client.force_login(beto)

    assert client.get(household_url(casa)).json()['role'] == 'viewer'
    assert client.get(household_url(campo)).json()['role'] == 'admin'


@pytest.mark.django_db
def test_a_stranger_gets_404(client: Client, casa: Household) -> None:
    client.force_login(User.objects.create_user('carla@example.com'))

    assert client.get(household_url(casa)).status_code == 404


@pytest.mark.django_db
def test_a_pending_member_gets_404(client: Client, ana: User, casa: Household) -> None:
    HouseholdMember.objects.filter(user=ana).update(role=Role.MEMBER, status=MemberStatus.PENDING)
    client.force_login(ana)

    assert client.get(household_url(casa)).status_code == 404


@pytest.mark.django_db
@pytest.mark.parametrize('household_id', [str(uuid.uuid4()), 'no-es-un-uuid', '1'])
def test_a_missing_or_malformed_household_gets_404(client: Client, ana: User, household_id: str) -> None:
    client.force_login(ana)

    assert client.get(household_url(household_id)).status_code == 404


@pytest.mark.django_db
def test_lists_only_my_active_households(client: Client, ana: User, beto: User, casa: Household) -> None:
    campo = Household.objects.create(name='Campo', color='#112233')
    HouseholdMember.objects.create(household=campo, user=ana, role=Role.MEMBER)
    HouseholdMember.objects.create(household=campo, user=beto, role=Role.MEMBER, status=MemberStatus.PENDING)
    HouseholdMember.objects.create(household=Household.objects.create(name='Ajeno'), user=beto)
    pendiente = Household.objects.create(name='Pendiente')
    HouseholdMember.objects.create(household=pendiente, user=ana, status=MemberStatus.PENDING)
    client.force_login(ana)

    response = client.get(HOUSEHOLDS_URL)

    assert response.json() == [
        {
            'id': str(campo.id),
            'name': 'Campo',
            'color': '#112233',
            'role': 'member',
            'member_count': 1,
        },
        {
            'id': str(casa.id),
            'name': 'Casa',
            'color': '#FF8800',
            'role': 'owner',
            'member_count': 2,
        },
    ]


@pytest.mark.django_db
def test_lists_nothing_without_households(client: Client, ana: User) -> None:
    client.force_login(ana)

    assert client.get(HOUSEHOLDS_URL).json() == []


def test_operation_ids_are_unique_across_spaces() -> None:
    from config.api import api

    schema = api.get_openapi_schema()
    ids = [op['operationId'] for methods in schema['paths'].values() for op in methods.values()]

    assert len(ids) == len(set(ids))


@pytest.mark.django_db
def test_creating_a_household_makes_the_creator_its_owner(client: Client, ana: User) -> None:
    client.force_login(ana)

    response = client.post(HOUSEHOLDS_URL, {'name': '  Casa  ', 'color': '#FF8800'}, content_type='application/json')

    assert response.status_code == 201
    body = response.json()
    assert body['name'] == 'Casa'
    assert body['color'] == '#FF8800'
    assert body['role'] == 'owner'
    assert body['member_count'] == 1
    member = HouseholdMember.objects.get(household_id=body['id'])
    assert (member.user, member.role, member.status) == (ana, Role.OWNER, MemberStatus.ACTIVE)
    assert client.get(household_url(body['id'])).json()['role'] == 'owner'


@pytest.mark.django_db
def test_a_household_without_color_gets_the_default(client: Client, ana: User) -> None:
    client.force_login(ana)

    response = client.post(HOUSEHOLDS_URL, {'name': 'Casa'}, content_type='application/json')

    assert response.json()['color'] == '#3DDC84'


@pytest.mark.django_db
@pytest.mark.parametrize(
    'payload',
    [{'name': ''}, {'name': '   '}, {'name': 'x' * 81}, {'name': 'Casa', 'color': 'verde'}, {'name': 'Casa', 'color': '#12345'}, {}],
)
def test_rejects_an_invalid_household(client: Client, ana: User, payload: dict[str, str]) -> None:
    client.force_login(ana)

    response = client.post(HOUSEHOLDS_URL, payload, content_type='application/json')

    assert response.status_code == 422
    assert not Household.objects.exists()


@pytest.mark.django_db
def test_creating_a_household_requires_a_session(client: Client) -> None:
    response = client.post(HOUSEHOLDS_URL, {'name': 'Casa'}, content_type='application/json')

    assert response.status_code == 401


@pytest.mark.django_db
def test_creating_a_household_requires_a_csrf_token(ana: User) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(ana)

    response = client.post(HOUSEHOLDS_URL, {'name': 'Casa'}, content_type='application/json')

    assert response.status_code == 403
    assert not Household.objects.exists()
