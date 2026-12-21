import re
from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from django.http import Http404, HttpRequest
from django.utils import timezone
from ninja import Router, Schema, Status
from ninja.errors import ValidationError
from pydantic import BeforeValidator, ConfigDict, Field, StringConstraints

from apps.categories.models import Category
from apps.households.permissions import Space, scoped_queryset, space_of
from apps.payment_methods.models import PaymentMethod, PaymentMethodKind

from .models import NAME_MAX_LENGTH, AmountKind, Currency, RecurringExpense
from .recurrence import Frequency, next_due_on

router = Router()

ISO_DAY = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def check_iso_day(value: object) -> object:
    # Pydantic acepta un número o un timestamp como fecha; acá solo vale el día, sin zona horaria.
    if not isinstance(value, str) or not ISO_DAY.match(value):
        raise ValueError('Escribí la fecha como AAAA-MM-DD.')
    return value


Day = Annotated[date, BeforeValidator(check_iso_day)]


class Body(Schema):
    model_config = ConfigDict(extra='forbid')

    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=NAME_MAX_LENGTH)]
    category_id: UUID
    currency: Currency
    frequency: Frequency
    starts_on: Day
    is_auto_debit: bool = False
    payment_method_id: UUID | None = None


Cents = Annotated[int, Field(strict=True, gt=0, le=10**14)]


class FixedIn(Body):
    amount_kind: Literal['fixed']
    amount_cents: Cents


class VariableIn(Body):
    amount_kind: Literal['variable']
    amount_cents: Cents | None = None


RecurringExpenseIn = Annotated[FixedIn | VariableIn, Field(discriminator='amount_kind')]


class RecurringExpenseOut(Schema):
    id: UUID
    name: str
    category_id: UUID
    amount_kind: AmountKind
    amount_cents: int | None
    currency: Currency
    frequency: Frequency
    starts_on: date
    next_due_on: date
    is_auto_debit: bool
    payment_method_id: UUID | None


def expense_out(expense: RecurringExpense, today: date) -> RecurringExpenseOut:
    frequency = Frequency(expense.frequency)
    return RecurringExpenseOut(
        id=expense.id,
        name=expense.name,
        category_id=expense.category_id,
        amount_kind=AmountKind(expense.amount_kind),
        amount_cents=expense.amount_cents,
        currency=Currency(expense.currency),
        frequency=frequency,
        starts_on=expense.starts_on,
        next_due_on=next_due_on(expense.starts_on, frequency, today),
        is_auto_debit=expense.is_auto_debit,
        payment_method_id=expense.payment_method_id,
    )


def field_error(field: str, message: str) -> ValidationError:
    return ValidationError([{'loc': ['body', field], 'msg': message, 'type': 'value_error'}])


def fields_of(payload: FixedIn | VariableIn, space: Space) -> dict[str, str | int | date | UUID | None]:
    if not Category.objects.filter(id=payload.category_id).exists():
        raise field_error('category_id', 'Elegí una categoría válida.')

    method = None
    if payload.payment_method_id is not None:
        method = scoped_queryset(PaymentMethod.objects.all(), space).filter(id=payload.payment_method_id).first()
        if method is None:
            raise field_error('payment_method_id', 'Elegí un medio de pago válido.')
    if payload.is_auto_debit and (method is None or method.kind == PaymentMethodKind.CASH):
        raise field_error('is_auto_debit', 'Elegí un medio de pago distinto de efectivo para el débito automático.')

    return {
        'name': payload.name,
        'category_id': payload.category_id,
        'amount_kind': payload.amount_kind,
        'amount_cents': payload.amount_cents,
        'currency': payload.currency,
        'frequency': payload.frequency,
        'starts_on': payload.starts_on,
        'is_auto_debit': payload.is_auto_debit,
        'payment_method_id': payload.payment_method_id,
    }


def get_expense(expense_id: UUID, space: Space) -> RecurringExpense:
    expense = scoped_queryset(RecurringExpense.objects.all(), space).filter(id=expense_id).first()
    if expense is None:
        raise Http404
    return expense


@router.get('', response=list[RecurringExpenseOut])
def list_recurring_expenses(request: HttpRequest) -> list[RecurringExpenseOut]:
    today = timezone.localdate()
    return [
        expense_out(expense, today)
        for expense in scoped_queryset(RecurringExpense.objects.all(), space_of(request))
    ]


@router.post('', response={201: RecurringExpenseOut})
def create_recurring_expense(request: HttpRequest, payload: RecurringExpenseIn) -> Status:
    space = space_of(request)
    expense = RecurringExpense.objects.create(owner=space.user, **fields_of(payload, space))
    return Status(201, expense_out(expense, timezone.localdate()))


@router.patch('/{uuid:expense_id}', response=RecurringExpenseOut)
def update_recurring_expense(
    request: HttpRequest, expense_id: UUID, payload: RecurringExpenseIn
) -> RecurringExpenseOut:
    space = space_of(request)
    expense = get_expense(expense_id, space)
    for field, value in fields_of(payload, space).items():
        setattr(expense, field, value)
    expense.save(force_update=True)
    return expense_out(expense, timezone.localdate())


@router.delete('/{uuid:expense_id}', response={204: None})
def delete_recurring_expense(request: HttpRequest, expense_id: UUID) -> Status:
    get_expense(expense_id, space_of(request)).delete()
    return Status(204, None)
