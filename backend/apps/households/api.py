from typing import Annotated

from django.db import transaction
from django.db.models import Count, Q
from django.http import Http404, HttpRequest
from ninja import Router, Schema, Status
from ninja.errors import HttpError
from ninja.security import django_auth
from pydantic import UUID4, StringConstraints

from apps.users.models import User

from .invites_api import router as invites_router
from .members import router as members_router
from .models import (
    DEFAULT_COLOR,
    NAME_MAX_LENGTH,
    Household,
    HouseholdMember,
    MemberStatus,
    Role,
)
from .permissions import lock_actor, require_role, space_of

households_router = Router(auth=django_auth)
household_router = Router()
space_router = Router()


class HouseholdOut(Schema):
    id: UUID4
    name: str
    color: str
    role: Role
    member_count: int


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=NAME_MAX_LENGTH)]
Color = Annotated[str, StringConstraints(pattern=r'^#[0-9A-Fa-f]{6}$')]


class HouseholdIn(Schema):
    name: Name
    color: Color = DEFAULT_COLOR


# Al editar el color es obligatorio: si se omitiera, volvería al verde sin que nadie lo pida.
class HouseholdUpdateIn(Schema):
    name: Name
    color: Color


class TransferIn(Schema):
    member_id: UUID4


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
            color=m.household.color,
            role=Role(m.role),
            member_count=m.member_count,
        )
        for m in memberships
    ]


@households_router.post('', response={201: HouseholdOut})
def create_household(request: HttpRequest, payload: HouseholdIn) -> Status:
    user = request.user
    assert isinstance(user, User)  # django_auth ya rechazó al anónimo
    # Sin Dueño el hogar quedaría huérfano: se crean juntos o ninguno
    with transaction.atomic():
        household = Household.objects.create(name=payload.name, color=payload.color)
        HouseholdMember.objects.create(household=household, user=user, role=Role.OWNER)
    return Status(
        201,
        HouseholdOut(id=household.id, name=household.name, color=household.color, role=Role.OWNER, member_count=1),
    )


def get_space(request: HttpRequest) -> SpaceOut:
    space = space_of(request)
    if space.household is None:
        return SpaceOut(kind='personal', name='Personal', role=None)
    return SpaceOut(kind='household', name=space.household.name, role=space.role)


# Dos routers con la misma ruta no se combinan: Django se queda con el primero y el resto da 405.
# Por eso las operaciones de un hogar viven en su propio router y get_space se registra en ambos.
household_router.get('', response=SpaceOut)(get_space)
space_router.get('', response=SpaceOut)(get_space)


@household_router.patch('', response=HouseholdOut)
def update_household(request: HttpRequest, payload: HouseholdUpdateIn) -> HouseholdOut:
    space = space_of(request)
    require_role(space, Role.ADMIN)
    household, role = space.household, space.role
    assert household is not None and role is not None  # HouseholdAuth siempre deja hogar y rol
    with transaction.atomic():
        lock_actor(space, Role.ADMIN)
        household.name = payload.name
        household.color = payload.color
        household.save(update_fields=['name', 'color'])
    return HouseholdOut(
        id=household.id,
        name=household.name,
        color=household.color,
        role=role,
        member_count=household.members.filter(status=MemberStatus.ACTIVE).count(),
    )


@household_router.delete('', response={204: None})
def delete_household(request: HttpRequest) -> Status:
    space = space_of(request)
    require_role(space, Role.OWNER)
    household = space.household
    assert household is not None
    with transaction.atomic():
        lock_actor(space, Role.OWNER)
        household.delete()
    return Status(204, None)


@household_router.post('/transfer', response={204: None})
def transfer_household(request: HttpRequest, payload: TransferIn) -> Status:
    space = space_of(request)
    require_role(space, Role.OWNER)
    household = space.household
    assert household is not None and space.member_id is not None  # HouseholdAuth siempre deja hogar y membresía
    # Se baja al Dueño antes de subir al otro: la base permite un solo Dueño por hogar.
    # Todo en una transacción para que un fallo no deje el hogar sin Dueño.
    with transaction.atomic():
        members = household.members.select_for_update()
        # Siempre primero quien actúa y después el destino, igual que el resto, para no cruzar bloqueos.
        owner = members.filter(id=space.member_id, role=Role.OWNER).first()
        if owner is None:
            raise HttpError(409, 'Ya no sos el Dueño de este hogar.')
        target = members.filter(id=payload.member_id).first()
        if target is None:
            raise Http404
        if target.id == space.member_id or target.status != MemberStatus.ACTIVE or target.role != Role.ADMIN:
            raise HttpError(409, 'El hogar solo se puede transferir a un Administrador activo.')
        owner.role = Role.ADMIN
        owner.save(update_fields=['role'])
        target.role = Role.OWNER
        target.save(update_fields=['role'])
    return Status(204, None)


household_router.add_router('/members', members_router)
household_router.add_router('/invites', invites_router)
