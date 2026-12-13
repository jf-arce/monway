from dataclasses import dataclass
from uuid import UUID

from django.db.models import Model, QuerySet
from django.http import Http404, HttpRequest
from ninja.errors import HttpError
from ninja.security import SessionAuth

from apps.users.models import User

from .models import Household, HouseholdMember, MemberStatus, Role

ROLE_RANK = {Role.VIEWER: 0, Role.MEMBER: 1, Role.ADMIN: 2, Role.OWNER: 3}


# En Personal no hay hogar ni rol.
@dataclass(frozen=True)
class Space:
    user: User
    household: Household | None = None
    role: Role | None = None
    member_id: UUID | None = None


class PersonalAuth(SessionAuth):
    def authenticate(self, request: HttpRequest, key: str | None) -> Space | None:
        user = super().authenticate(request, key)
        return Space(user=user) if isinstance(user, User) else None


class HouseholdAuth(SessionAuth):
    def authenticate(self, request: HttpRequest, key: str | None) -> Space | None:
        user = super().authenticate(request, key)
        if not isinstance(user, User):
            return None
        household_id = request.resolver_match.kwargs.get('household_id') if request.resolver_match else None
        if household_id is None:
            raise Http404
        # Un hogar ajeno, inexistente o con membresía pendiente no se distingue: siempre 404.
        member = (
            HouseholdMember.objects.select_related('household')
            .filter(household_id=household_id, user=user, status=MemberStatus.ACTIVE)
            .first()
        )
        if member is None:
            raise Http404
        return Space(user=user, household=member.household, role=Role(member.role), member_id=member.id)


def space_of(request: HttpRequest) -> Space:
    # `auth` lo agrega Ninja a la request; los routers de espacio siempre usan PersonalAuth o HouseholdAuth.
    space: object = getattr(request, 'auth', None)
    if not isinstance(space, Space):
        raise HttpError(401, 'Unauthorized')
    return space


def scoped_queryset[M: Model](queryset: QuerySet[M], space: Space) -> QuerySet[M]:
    # Los modelos sin `household` (medios de pago, ingresos) son solo de Personal.
    only_personal = not any(f.name == 'household' for f in queryset.model._meta.get_fields())
    if only_personal:
        return queryset.none() if space.household else queryset.filter(owner=space.user)
    if space.household is None:
        return queryset.filter(owner=space.user, household=None)
    return queryset.filter(household=space.household)


def require_role(space: Space, min_role: Role) -> None:
    if space.role is not None and ROLE_RANK[space.role] < ROLE_RANK[min_role]:
        raise HttpError(403, 'No tenés permiso para hacer esto.')


def lock_actor(space: Space, min_role: Role) -> None:
    """Vuelve a comprobar el rol de quien actúa, con la fila bloqueada, dentro de una transacción.

    `HouseholdAuth` leyó el rol al empezar el pedido: una transferencia que termine entremedio
    lo dejaría desactualizado y autorizaría de más. Va después de `require_role`, que sigue
    decidiendo primero para no revelar ids.
    """
    if space.member_id is None:
        raise Http404
    member = (
        HouseholdMember.objects.select_for_update()
        .filter(id=space.member_id, status=MemberStatus.ACTIVE)
        .first()
    )
    if member is None:
        raise Http404
    require_role(Space(user=space.user, household=space.household, role=Role(member.role)), min_role)
