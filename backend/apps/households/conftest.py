import pytest

from apps.users.models import User

from .models import Household, HouseholdMember, MemberStatus, Role


@pytest.fixture
def casa() -> Household:
    return Household.objects.create(name='Casa')


def add_member(
    household: Household, email: str, role: Role, status: MemberStatus = MemberStatus.ACTIVE, **names: str
) -> HouseholdMember:
    user = User.objects.create_user(email, **names)
    return HouseholdMember.objects.create(household=household, user=user, role=role, status=status)
