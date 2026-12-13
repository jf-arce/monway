from datetime import datetime
from typing import Literal
from uuid import UUID

from django.db import transaction
from django.http import Http404, HttpRequest
from django.utils import timezone
from ninja import Router, Schema, Status
from pydantic import UUID4

from .invites import create_invite
from .models import Role
from .permissions import lock_actor, require_role, space_of

router = Router()


class InviteIn(Schema):
    # El rol Dueño no se da por invitación: solo se mueve con la transferencia
    role: Literal[Role.ADMIN, Role.MEMBER, Role.VIEWER]


class InviteOut(Schema):
    id: UUID4
    role: Role
    created_by: str | None
    created_at: datetime
    expires_at: datetime


class InviteCreatedOut(InviteOut):
    # Se devuelve una única vez: después solo queda el hash.
    token: str


def creator_name(first_name: str, last_name: str, email: str) -> str:
    return f'{first_name} {last_name}'.strip() or email


@router.get('', response=list[InviteOut])
def list_invites(request: HttpRequest) -> list[InviteOut]:
    space = space_of(request)
    require_role(space, Role.ADMIN)
    household = space.household
    assert household is not None  # HouseholdAuth siempre deja el hogar
    invites = (
        household.invites.select_related('created_by')
        .filter(used_at__isnull=True, expires_at__gt=timezone.now())
        .order_by('-created_at')
    )
    return [
        InviteOut(
            id=invite.id,
            role=Role(invite.role),
            created_by=(
                creator_name(invite.created_by.first_name, invite.created_by.last_name, invite.created_by.email)
                if invite.created_by
                else None
            ),
            created_at=invite.created_at,
            expires_at=invite.expires_at,
        )
        for invite in invites
    ]


@router.post('', response={201: InviteCreatedOut})
def create_household_invite(request: HttpRequest, payload: InviteIn) -> Status:
    space = space_of(request)
    require_role(space, Role.ADMIN)
    # Un Administrador no da un rol igual al suyo: solo el Dueño suma Administradores.
    if payload.role == Role.ADMIN:
        require_role(space, Role.OWNER)
    household = space.household
    assert household is not None  # HouseholdAuth siempre deja el hogar
    with transaction.atomic():
        lock_actor(space, Role.OWNER if payload.role == Role.ADMIN else Role.ADMIN)
        invite, token = create_invite(household, Role(payload.role), space.user)
    user = space.user
    return Status(
        201,
        InviteCreatedOut(
            id=invite.id,
            role=Role(invite.role),
            created_by=creator_name(user.first_name, user.last_name, user.email),
            created_at=invite.created_at,
            expires_at=invite.expires_at,
            token=token,
        ),
    )


@router.delete('/{uuid:invite_id}', response={204: None})
def revoke_invite(request: HttpRequest, invite_id: UUID) -> Status:
    space = space_of(request)
    require_role(space, Role.ADMIN)
    household = space.household
    assert household is not None  # HouseholdAuth siempre deja el hogar
    deleted, _ = household.invites.filter(id=invite_id, used_at__isnull=True).delete()
    if not deleted:
        raise Http404
    return Status(204, None)
