from django.db.models import Count, Q
from django.http import HttpRequest
from ninja import Router, Schema
from ninja.security import django_auth
from pydantic import UUID4

from apps.users.models import User

from .models import HouseholdIcon, MemberStatus, Role
from .permissions import space_of

households_router = Router(auth=django_auth)
space_router = Router()


class HouseholdOut(Schema):
    id: UUID4
    name: str
    icon: HouseholdIcon
    color: str
    role: Role
    member_count: int


class SpaceOut(Schema):
    kind: str
    name: str
    role: Role | None


@households_router.get('', response=list[HouseholdOut])
def list_households(request: HttpRequest) -> list[HouseholdOut]:
    user = request.user
    assert isinstance(user, User)  # django_auth ya rechazó al anónimo
    memberships = (
        user.household_memberships.filter(status=MemberStatus.ACTIVE)
        .select_related('household')
        .annotate(
            member_count=Count(
                'household__members', filter=Q(household__members__status=MemberStatus.ACTIVE)
            )
        )
        .order_by('household__name')
    )
    return [
        HouseholdOut(
            id=m.household.id,
            name=m.household.name,
            icon=HouseholdIcon(m.household.icon),
            color=m.household.color,
            role=Role(m.role),
            member_count=m.member_count,
        )
        for m in memberships
    ]


@space_router.get('', response=SpaceOut)
def get_space(request: HttpRequest) -> SpaceOut:
    space = space_of(request)
    if space.household is None:
        return SpaceOut(kind='personal', name='Personal', role=None)
    return SpaceOut(kind='household', name=space.household.name, role=space.role)
