from collections.abc import Iterable

from allauth.socialaccount.models import SocialAccount
from allauth.socialaccount.providers.google.provider import GoogleAccount
from django.http import HttpRequest
from ninja import Router, Schema
from ninja.security import django_auth

from .models import User

router = Router(auth=django_auth)


class MeOut(Schema):
    first_name: str
    last_name: str
    email: str
    avatar_url: str | None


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
    )
