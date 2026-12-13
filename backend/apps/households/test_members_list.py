import pytest
from allauth.account.models import EmailAddress
from allauth.socialaccount.models import SocialAccount
from django.db import connection
from django.test import Client
from django.test.utils import CaptureQueriesContext

from apps.users.models import User

from .models import Household, HouseholdMember, MemberStatus, Role
from .test_spaces import household_url

PICTURE = 'https://example.com/ana.png'


def members_url(household: Household) -> str:
    return f'{household_url(household)}/members'


def add(household: Household, email: str, role: Role, status: MemberStatus = MemberStatus.ACTIVE, **names: str) -> User:
    user = User.objects.create_user(email, **names)
    HouseholdMember.objects.create(household=household, user=user, role=role, status=status)
    return user


@pytest.fixture
def casa() -> Household:
    return Household.objects.create(name='Casa')


@pytest.mark.django_db
def test_requires_a_session(client: Client, casa: Household) -> None:
    assert client.get(members_url(casa)).status_code == 401


@pytest.mark.django_db
def test_a_stranger_gets_404(client: Client, casa: Household) -> None:
    client.force_login(User.objects.create_user('ajeno@example.com'))

    assert client.get(members_url(casa)).status_code == 404


@pytest.mark.django_db
@pytest.mark.parametrize('role', list(Role))
def test_every_role_sees_the_active_members_and_their_emails(client: Client, casa: Household, role: Role) -> None:
    if role == Role.OWNER:
        me = add(casa, 'ana@example.com', Role.OWNER, first_name='Ana', last_name='Paz')
    else:
        add(casa, 'ana@example.com', Role.OWNER, first_name='Ana', last_name='Paz')
        me = add(casa, 'yo@example.com', role)
    add(casa, 'beto@example.com', Role.VIEWER)
    client.force_login(me)

    body = client.get(members_url(casa)).json()

    emails = [m['email'] for m in body]
    assert 'ana@example.com' in emails and 'beto@example.com' in emails
    assert [m['email'] for m in body if m['is_me']] == [me.email]
    owner = next(m for m in body if m['role'] == 'owner')
    assert owner['name'] == 'Ana Paz'
    assert owner['status'] == 'active'
    assert owner['email_verified'] is None


@pytest.mark.django_db
def test_lists_the_members_by_role(client: Client, casa: Household) -> None:
    add(casa, 'lector@example.com', Role.VIEWER)
    add(casa, 'miembro@example.com', Role.MEMBER)
    me = add(casa, 'dueno@example.com', Role.OWNER)
    add(casa, 'admin@example.com', Role.ADMIN)
    client.force_login(me)

    roles = [m['role'] for m in client.get(members_url(casa)).json()]

    assert roles == ['owner', 'admin', 'member', 'viewer']


@pytest.mark.django_db
@pytest.mark.parametrize(('role', 'sees_pending'), [(Role.OWNER, True), (Role.ADMIN, True), (Role.MEMBER, False), (Role.VIEWER, False)])
def test_only_owner_and_admin_see_pending_members(client: Client, casa: Household, role: Role, sees_pending: bool) -> None:
    if role != Role.OWNER:
        add(casa, 'dueno@example.com', Role.OWNER)
    me = add(casa, 'yo@example.com', role)
    add(casa, 'nuevo@example.com', Role.MEMBER, MemberStatus.PENDING)
    client.force_login(me)

    statuses = {m['email']: m['status'] for m in client.get(members_url(casa)).json()}

    assert ('nuevo@example.com' in statuses) is sees_pending
    if sees_pending:
        assert statuses['nuevo@example.com'] == 'pending'


@pytest.mark.django_db
def test_a_google_account_has_a_verified_email_and_a_photo(client: Client, casa: Household) -> None:
    me = add(casa, 'dueno@example.com', Role.OWNER)
    google = add(casa, 'google@example.com', Role.MEMBER, MemberStatus.PENDING)
    EmailAddress.objects.create(user=google, email=google.email, verified=True, primary=True)
    SocialAccount.objects.create(user=google, provider='google', uid='1', extra_data={'picture': PICTURE})
    client.force_login(me)

    pending = next(m for m in client.get(members_url(casa)).json() if m['status'] == 'pending')

    assert pending['email_verified'] is True
    assert pending['avatar_url'] == PICTURE


@pytest.mark.django_db
def test_a_password_account_has_an_unverified_email(client: Client, casa: Household) -> None:
    me = add(casa, 'dueno@example.com', Role.OWNER)
    with_record = add(casa, 'sin-verificar@example.com', Role.MEMBER, MemberStatus.PENDING)
    EmailAddress.objects.create(user=with_record, email=with_record.email, verified=False, primary=True)
    add(casa, 'sin-registro@example.com', Role.MEMBER, MemberStatus.PENDING)
    client.force_login(me)

    pending = [m for m in client.get(members_url(casa)).json() if m['status'] == 'pending']

    assert [m['email_verified'] for m in pending] == [False, False]
    assert all(m['avatar_url'] is None for m in pending)


@pytest.mark.django_db
def test_a_verified_old_email_does_not_verify_the_current_one(client: Client, casa: Household) -> None:
    me = add(casa, 'dueno@example.com', Role.OWNER)
    user = add(casa, 'nuevo@example.com', Role.MEMBER, MemberStatus.PENDING)
    EmailAddress.objects.create(user=user, email='viejo@example.com', verified=True, primary=False)
    client.force_login(me)

    pending = next(m for m in client.get(members_url(casa)).json() if m['status'] == 'pending')

    assert pending['email_verified'] is False


@pytest.mark.django_db
def test_does_not_mix_households(client: Client, casa: Household) -> None:
    me = add(casa, 'dueno@example.com', Role.OWNER)
    campo = Household.objects.create(name='Campo')
    add(campo, 'otro@example.com', Role.OWNER)
    client.force_login(me)

    emails = [m['email'] for m in client.get(members_url(casa)).json()]

    assert emails == ['dueno@example.com']


def count_queries(client: Client, household: Household) -> int:
    with CaptureQueriesContext(connection) as queries:
        assert client.get(members_url(household)).status_code == 200
    return len(queries)


@pytest.mark.django_db
def test_the_number_of_queries_does_not_grow_with_the_members(client: Client, casa: Household) -> None:
    me = add(casa, 'dueno@example.com', Role.OWNER)
    client.force_login(me)
    add(casa, 'uno@example.com', Role.MEMBER)
    few = count_queries(client, casa)

    for index in range(8):
        user = add(casa, f'miembro{index}@example.com', Role.MEMBER, MemberStatus.PENDING if index % 2 else MemberStatus.ACTIVE)
        SocialAccount.objects.create(user=user, provider='google', uid=str(index), extra_data={'picture': PICTURE})
        EmailAddress.objects.create(user=user, email=user.email, verified=True)

    assert count_queries(client, casa) == few
