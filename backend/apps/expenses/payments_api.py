from typing import Annotated
from uuid import UUID, uuid4

from django.db import transaction
from django.http import HttpRequest
from django.utils import timezone
from ninja import Router, Schema, Status
from ninja.errors import HttpError
from pydantic import Field

from apps.calculations.recurring import recurring_month
from apps.households.permissions import scoped_queryset, space_of
from apps.recurring_expenses.api import Day, next_payment_of
from apps.recurring_expenses.api import get_expense as get_recurring
from apps.recurring_expenses.models import RecurringExpense

from .api import (
    ArsExpenseIn,
    ExpenseOut,
    UsdExpenseIn,
    expense_out,
    expenses_of,
    fields_of,
    get_expense,
    save_plan,
)
from .models import Expense
from .recurring_payments import apply_amount

# "Ya lo pagué" de un gasto que se repite. Solo cuelga de Personal, como esos gastos.
router = Router()


class RecurringSummaryOut(Schema):
    pending_ars_cents: int
    pending_usd_cents: int
    paid_ars_cents: int
    paid_usd_cents: int
    missing_amount_count: int


@router.get('/summary', response=RecurringSummaryOut)
def read_recurring_summary(request: HttpRequest) -> RecurringSummaryOut:
    space = space_of(request)
    month = recurring_month(
        scoped_queryset(RecurringExpense.objects.all(), space), expenses_of(space), timezone.localdate()
    )
    return RecurringSummaryOut.from_orm(month)


class ArsPaymentIn(ArsExpenseIn):
    # El vencimiento que la persona vio al pagar: si ya no es el que sigue, no se paga otro sin querer.
    due_on: Day


class UsdPaymentIn(UsdExpenseIn):
    due_on: Day


PaymentIn = Annotated[ArsPaymentIn | UsdPaymentIn, Field(discriminator='currency')]


@router.post('/{uuid:expense_id}/payments', response={200: ExpenseOut, 201: ExpenseOut})
def pay_recurring_expense(request: HttpRequest, expense_id: UUID, payload: PaymentIn) -> Status:
    space = space_of(request)
    client_id = payload.client_id or uuid4()
    with transaction.atomic():
        recurring = get_recurring(expense_id, space, lock=True)
        repeated = expenses_of(space).filter(
            owner=space.user, client_id=client_id, recurring_expense=recurring,
        ).first()
        if repeated is not None:
            return Status(200, expense_out(repeated, space))
        if payload.due_on != next_payment_of(recurring):
            raise HttpError(409, 'Ese pago ya no es el que sigue.')
        payment = Expense.objects.create(
            **{**fields_of(payload, space), 'is_one_off': False},
            owner=space.user,
            client_id=client_id,
            recurring_expense=recurring,
            due_on=payload.due_on,
        )
        save_plan(payment, payload.installments)
        apply_amount(recurring, payment)
    return Status(201, expense_out(get_expense(payment.id, space), space))
