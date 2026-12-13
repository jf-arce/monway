import hashlib
import secrets
from datetime import timedelta

from django.utils import timezone

from apps.users.models import User

from .models import Household, HouseholdInvite, Role

# Corre para aceptar, no para aprobar.
INVITE_LIFETIME = timedelta(hours=48)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_invite(household: Household, role: Role, created_by: User) -> tuple[HouseholdInvite, str]:
    token = secrets.token_urlsafe(32)
    now = timezone.now()
    invite = HouseholdInvite.objects.create(
        household=household,
        role=role,
        token_hash=hash_token(token),
        created_by=created_by,
        created_at=now,
        expires_at=now + INVITE_LIFETIME,
    )
    return invite, token


def find_invite(token: str) -> HouseholdInvite | None:
    return (
        HouseholdInvite.objects.select_related('household', 'created_by')
        .filter(token_hash=hash_token(token))
        .first()
    )
