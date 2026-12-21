from uuid import UUID

from django.db import transaction
from django.http import Http404, HttpRequest
from ninja import Router, Schema, Status

from apps.households.models import HouseholdMember, MemberStatus, Role
from apps.households.permissions import Space, require_role, space_of

from .api import lock_expense

# Solo cuelga de Personal: no hay camino de vuelta, porque en el hogar los demás ya lo vieron.
router = Router()


class MoveIn(Schema):
    household_id: UUID


@router.post('/{uuid:expense_id}/move', response={204: None})
def move_expense(request: HttpRequest, expense_id: UUID, payload: MoveIn) -> Status:
    space = space_of(request)
    with transaction.atomic():
        # El rol se lee con la fila bloqueada, para que un cambio simultáneo no autorice de más.
        member = (
            HouseholdMember.objects.select_for_update(of=('self',))
            .select_related('household')
            .filter(household_id=payload.household_id, user=space.user, status=MemberStatus.ACTIVE)
            .first()
        )
        if member is None:
            raise Http404
        require_role(Space(user=space.user, household=member.household, role=Role(member.role)), Role.MEMBER)
        expense = lock_expense(expense_id, space)
        expense.household = member.household
        expense.paid_by = space.user
        expense.save(update_fields=['household', 'paid_by'])
    return Status(204, None)
