from collections import defaultdict
from typing import Literal
from uuid import UUID

from allauth.account.models import EmailAddress
from allauth.socialaccount.models import SocialAccount
from django.db import transaction
from django.http import Http404, HttpRequest
from django.utils import timezone
from ninja import Router, Schema, Status
from ninja.errors import HttpError
from pydantic import UUID4

from apps.users.api import google_avatar_url
from apps.users.models import User

from .models import HouseholdMember, MemberStatus, Role
from .permissions import ROLE_RANK, Space, lock_actor, require_role, space_of

router = Router()


class MemberOut(Schema):
    id: UUID4
    # Para elegir quién pagó un gasto, que apunta al usuario y no a la membresía.
    user_id: UUID4
    name: str
    email: str
    avatar_url: str | None
    role: Role
    status: MemberStatus
    is_me: bool
    # Solo en los pendientes: es lo que el Dueño mira antes de aprobar.
    email_verified: bool | None


def member_out(
    member: HouseholdMember,
    viewer: User,
    google_accounts: dict[UUID, list[SocialAccount]],
    verified_emails: set[tuple[UUID, str]],
) -> MemberOut:
    user = member.user
    pending = member.status == MemberStatus.PENDING
    return MemberOut(
        id=member.id,
        user_id=user.id,
        name=f'{user.first_name} {user.last_name}'.strip(),
        email=user.email,
        avatar_url=google_avatar_url(user, google_accounts.get(user.id, [])),
        role=Role(member.role),
        status=MemberStatus(member.status),
        is_me=user.id == viewer.id,
        email_verified=(user.id, user.email.lower()) in verified_emails if pending else None,
    )


def members_out(members: list[HouseholdMember], viewer: User) -> list[MemberOut]:
    # Dos consultas para todos, en lugar de una por miembro.
    user_ids = [m.user_id for m in members]
    google_accounts: dict[UUID, list[SocialAccount]] = defaultdict(list)
    for account in SocialAccount.objects.filter(user_id__in=user_ids, provider='google'):
        google_accounts[account.user_id].append(account)
    verified_emails = {
        (address.user_id, address.email.lower())
        for address in EmailAddress.objects.filter(user_id__in=user_ids, verified=True)
    }
    return [member_out(m, viewer, google_accounts, verified_emails) for m in members]


@router.get('', response=list[MemberOut])
def list_members(request: HttpRequest) -> list[MemberOut]:
    space = space_of(request)
    household = space.household
    assert household is not None  # HouseholdAuth siempre deja el hogar
    can_see_pending = space.role in (Role.OWNER, Role.ADMIN)
    members = household.members.select_related('user')
    if not can_see_pending:
        members = members.filter(status=MemberStatus.ACTIVE)
    ordered = sorted(members, key=lambda m: (-ROLE_RANK[Role(m.role)], m.joined_at))
    return members_out(ordered, space.user)


class RoleIn(Schema):
    # El rol Dueño solo se mueve con la transferencia
    role: Literal[Role.ADMIN, Role.MEMBER, Role.VIEWER]


def find_member(space: Space, member_id: UUID) -> HouseholdMember:
    household = space.household
    assert household is not None  # HouseholdAuth siempre deja el hogar
    member = household.members.select_related('user').select_for_update(of=('self',)).filter(id=member_id).first()
    if member is None:
        raise Http404
    return member


@router.patch('/{uuid:member_id}', response=MemberOut)
def change_role(request: HttpRequest, member_id: UUID, payload: RoleIn) -> MemberOut:
    space = space_of(request)
    require_role(space, Role.OWNER)
    with transaction.atomic():
        lock_actor(space, Role.OWNER)
        member = find_member(space, member_id)
        if member.role == Role.OWNER:
            raise HttpError(409, 'El Dueño no puede cambiar su rol. Transferí el hogar a un Administrador.')
        if member.status == MemberStatus.PENDING:
            raise HttpError(409, 'Primero hay que aprobar a la persona.')
        if member.role != payload.role:
            member.role = payload.role
            member.save(update_fields=['role'])
    return members_out([member], space.user)[0]


# Quitar a alguien, rechazar a un pendiente y salir del hogar son la misma baja: la membresía se borra.
@router.delete('/{uuid:member_id}', response={204: None})
def remove_member(request: HttpRequest, member_id: UUID) -> Status:
    space = space_of(request)
    # Salir es lo único que puede hacer quien no es Dueño, y se decide sin buscar a nadie más.
    if member_id != space.member_id:
        require_role(space, Role.OWNER)
    with transaction.atomic():
        if member_id != space.member_id:
            lock_actor(space, Role.OWNER)
        member = find_member(space, member_id)
        if member.role == Role.OWNER:
            raise HttpError(409, 'El Dueño no puede salir del hogar. Transferilo a un Administrador o eliminalo.')
        member.delete()
    return Status(204, None)


@router.post('/{uuid:member_id}/approve', response=MemberOut)
def approve_member(request: HttpRequest, member_id: UUID) -> MemberOut:
    space = space_of(request)
    require_role(space, Role.OWNER)
    with transaction.atomic():
        lock_actor(space, Role.OWNER)
        member = find_member(space, member_id)
        if member.status != MemberStatus.PENDING:
            raise HttpError(409, 'Esta persona ya es parte del hogar.')
        member.status = MemberStatus.ACTIVE
        # La fecha de ingreso es la de la aprobación, no la de cuando aceptó el enlace.
        member.joined_at = timezone.now()
        member.save(update_fields=['status', 'joined_at'])
    return members_out([member], space.user)[0]
