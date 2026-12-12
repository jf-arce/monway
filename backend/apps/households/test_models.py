import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from apps.users.models import User

from .models import Household, HouseholdMember, Role


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def beto() -> User:
    return User.objects.create_user('beto@example.com')


@pytest.mark.django_db
@pytest.mark.parametrize('color', ['verde', '#12345', '#GGGGGG', '3DDC84'])
def test_rejects_an_invalid_color(color: str) -> None:
    with pytest.raises(ValidationError):
        Household(name='Casa', color=color).full_clean()


@pytest.mark.django_db
def test_rejects_an_unknown_icon() -> None:
    with pytest.raises(ValidationError):
        Household(name='Casa', icon='rocket').full_clean()


@pytest.mark.django_db
def test_accepts_the_defaults() -> None:
    Household(name='Casa').full_clean()


@pytest.mark.django_db
def test_a_person_can_belong_to_several_households(ana: User) -> None:
    casa = Household.objects.create(name='Casa')
    campo = Household.objects.create(name='Campo')
    HouseholdMember.objects.create(household=casa, user=ana, role=Role.OWNER)
    HouseholdMember.objects.create(household=campo, user=ana, role=Role.VIEWER)

    assert ana.household_memberships.count() == 2


@pytest.mark.django_db
def test_a_person_joins_a_household_once(ana: User) -> None:
    casa = Household.objects.create(name='Casa')
    HouseholdMember.objects.create(household=casa, user=ana)

    with pytest.raises(IntegrityError), transaction.atomic():
        HouseholdMember.objects.create(household=casa, user=ana, role=Role.ADMIN)


@pytest.mark.django_db
def test_a_household_has_a_single_owner(ana: User, beto: User) -> None:
    casa = Household.objects.create(name='Casa')
    HouseholdMember.objects.create(household=casa, user=ana, role=Role.OWNER)

    with pytest.raises(IntegrityError), transaction.atomic():
        HouseholdMember.objects.create(household=casa, user=beto, role=Role.OWNER)
