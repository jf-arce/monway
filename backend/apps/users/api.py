from collections.abc import Iterable

from allauth.socialaccount.models import SocialAccount
from allauth.socialaccount.providers.google.provider import GoogleAccount
from django.db import transaction
from django.http import HttpRequest
from django.utils import timezone
from ninja import Router, Schema, Status
from ninja.security import django_auth

from .models import User

router = Router(auth=django_auth)


class MeOut(Schema):
    first_name: str
    last_name: str
    email: str
    avatar_url: str | None
    needs_onboarding: bool
    setup_hidden: bool


def google_avatar_url(user: User, accounts: Iterable[SocialAccount] | None = None) -> str | None:
    # `accounts` permite pasar las cuentas ya cargadas para no consultar una vez por usuario.
    if accounts is None:
        accounts = SocialAccount.objects.filter(user=user, provider='google')
    account = next((a for a in accounts if a.provider == 'google'), None)
    # Sin pasar por get_avatar_url() de la cuenta: busca las credenciales de Google y
    # falla si no están configuradas.
    return GoogleAccount(account).get_avatar_url() if account else None


@router.get('/me', response=MeOut)
def me(request: HttpRequest) -> MeOut:
    user = request.user
    assert isinstance(user, User)  # django_auth ya rechazó al anónimo
    return MeOut(
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        avatar_url=google_avatar_url(user),
        needs_onboarding=user.onboarding_finished_at is None,
        setup_hidden=user.setup_hidden_at is not None,
    )


@router.post('/me/onboarding/finish', response={204: None})
def finish_onboarding(request: HttpRequest) -> Status[None]:
    assert isinstance(request.user, User)
    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=request.user.pk)
        if user.onboarding_finished_at is None:
            user.onboarding_finished_at = timezone.now()
            user.save(update_fields=['onboarding_finished_at'])
    return Status(204, None)


@router.post('/me/setup/hide', response={204: None})
def hide_setup(request: HttpRequest) -> Status[None]:
    assert isinstance(request.user, User)
    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=request.user.pk)
        if user.setup_hidden_at is None:
            user.setup_hidden_at = timezone.now()
            user.save(update_fields=['setup_hidden_at'])
    return Status(204, None)
