from datetime import datetime
from typing import Literal

from django.db import IntegrityError, transaction
from django.http import HttpRequest
from django.utils import timezone
from ninja import Router, Schema
from ninja.errors import HttpError
from ninja.security import django_auth
from pydantic import UUID4

from apps.users.models import User

from .invites import find_invite
from .models import HouseholdInvite, HouseholdMember, MemberStatus, Role

# Estas rutas no cuelgan de un hogar: quien las usa todavía no es miembro.
router = Router()

InviteStatus = Literal['open', 'pending', 'member']


class InvitePreviewOut(Schema):
    # Solo para quien ya es miembro: el enlace lo puede ver cualquiera que lo tenga.
    household_id: UUID4 | None
    household_name: str
    household_color: str
    role: Role
    invited_by: str | None
    expires_at: datetime
    status: InviteStatus


def preview_of(invite: HouseholdInvite, status: InviteStatus) -> InvitePreviewOut:
    inviter = invite.created_by
    return InvitePreviewOut(
        household_id=invite.household_id if status == 'member' else None,
        household_name=invite.household.name,
        household_color=invite.household.color,
        role=Role(invite.role),
        # Solo el nombre de pila: el enlace lo puede ver cualquiera que lo tenga.
        invited_by=(inviter.first_name or None) if inviter else None,
        expires_at=invite.expires_at,
        status=status,
    )


def used_by(invite: HouseholdInvite, user: object) -> bool:
    return isinstance(user, User) and user.is_authenticated and invite.used_by_id == user.id


def membership_status(invite: HouseholdInvite, user: object) -> InviteStatus | None:
    if not isinstance(user, User) or not user.is_authenticated:
        return None
    status = (
        HouseholdMember.objects.filter(household=invite.household, user=user)
        .values_list('status', flat=True)
        .first()
    )
    if status is None:
        return None
    return 'pending' if status == MemberStatus.PENDING else 'member'


@router.get('/{token}', response=InvitePreviewOut, auth=None)
def preview_invite(request: HttpRequest, token: str) -> InvitePreviewOut:
    invite = find_invite(token)
    if invite is None:
        raise HttpError(404, 'No encontramos esa invitación.')
    status = membership_status(invite, request.user)
    if invite.used_at is not None:
        # Una invitación usada solo la sigue viendo quien la usó, aunque otro miembro del hogar tenga el enlace.
        if status is None or not used_by(invite, request.user):
            raise HttpError(410, 'Esta invitación ya se usó.')
        return preview_of(invite, status)
    if invite.is_expired():
        raise HttpError(410, 'Esta invitación venció.')
    return preview_of(invite, status or 'open')


@router.post('/{token}/accept', response=InvitePreviewOut, auth=django_auth)
def accept_invite(request: HttpRequest, token: str) -> InvitePreviewOut:
    user = request.user
    assert isinstance(user, User)  # django_auth ya rechazó al anónimo
    invite = find_invite(token)
    if invite is None:
        raise HttpError(404, 'No encontramos esa invitación.')
    if membership_status(invite, user) is not None:
        raise HttpError(409, 'Ya sos parte de este hogar o estás esperando que te aprueben.')
    try:
        with transaction.atomic():
            now = timezone.now()
            # El UPDATE condicionado es lo que hace que la invitación sirva una sola vez, aunque lleguen dos a la vez.
            claimed = HouseholdInvite.objects.filter(
                id=invite.id, used_at__isnull=True, expires_at__gt=now
            ).update(used_at=now, used_by=user)
            if not claimed:
                raise HttpError(410, 'Esta invitación ya no sirve.')
            HouseholdMember.objects.create(
                household=invite.household, user=user, role=invite.role, status=MemberStatus.PENDING
            )
    except IntegrityError:
        raise HttpError(409, 'Ya sos parte de este hogar o estás esperando que te aprueben.') from None
    return preview_of(invite, 'pending')
