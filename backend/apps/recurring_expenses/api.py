import re
from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from django.core.files.base import ContentFile
from django.db import transaction
from django.db.models import Max, Q
from django.http import FileResponse, Http404, HttpRequest
from django.utils import timezone
from ninja import File, Router, Schema, Status
from ninja.errors import ValidationError
from ninja.files import UploadedFile
from pydantic import BeforeValidator, ConfigDict, Field, StringConstraints

from apps.calculations.recurring import month_end, unpaid_count
from apps.categories.models import Category
from apps.households.permissions import Space, scoped_queryset, space_of
from apps.payment_methods.models import PaymentMethod, PaymentMethodKind

from .amount_history import record_amount
from .images import InvalidImage, image_url, square_thumbnail
from .models import NAME_MAX_LENGTH, AmountKind, Currency, RecurringExpense
from .recurrence import Frequency, add_months, pending_due_on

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
    # El primer vencimiento sin pagar. Si ya pasó, está vencido.
    next_due_on: date
    # Cuántos vencimientos faltan pagar hasta fin de mes, contando los vencidos.
    pending_count: int
    is_auto_debit: bool
    payment_method_id: UUID | None
    # El día del último pago de este mes, si lo hubo.
    paid_on: date | None
    image_url: str | None


class AmountOut(Schema):
    id: UUID
    recorded_on: date
    amount_cents: int
    currency: Currency


def next_payment_of(expense: RecurringExpense) -> date:
    last_paid = expense.payments.aggregate(last=Max('due_on'))['last']
    return pending_due_on(expense.starts_on, Frequency(expense.frequency), expense.tracked_from, last_paid)


def month_payments(today: date) -> Q:
    first_day = today.replace(day=1)
    return Q(payments__spent_on__gte=first_day, payments__spent_on__lt=add_months(first_day, 1))


def paid_on_of(expense: RecurringExpense, today: date) -> date | None:
    return expense.payments.filter(
        spent_on__gte=today.replace(day=1), spent_on__lt=add_months(today.replace(day=1), 1)
    ).aggregate(last=Max('spent_on'))['last']


def expense_out(
    expense: RecurringExpense, next_due_on: date, paid_on: date | None, today: date
) -> RecurringExpenseOut:
    return RecurringExpenseOut(
        id=expense.id,
        name=expense.name,
        category_id=expense.category_id,
        amount_kind=AmountKind(expense.amount_kind),
        amount_cents=expense.amount_cents,
        currency=Currency(expense.currency),
        frequency=Frequency(expense.frequency),
        starts_on=expense.starts_on,
        next_due_on=next_due_on,
        pending_count=unpaid_count(expense.starts_on, Frequency(expense.frequency), next_due_on, month_end(today)),
        is_auto_debit=expense.is_auto_debit,
        payment_method_id=expense.payment_method_id,
        paid_on=paid_on,
        image_url=image_url(expense.id, expense.image.name),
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


def get_expense(expense_id: UUID, space: Space, *, lock: bool = False) -> RecurringExpense:
    expenses = RecurringExpense.objects.select_for_update() if lock else RecurringExpense.objects.all()
    expense = scoped_queryset(expenses, space).filter(id=expense_id).first()
    if expense is None:
        raise Http404
    return expense


@router.get('', response=list[RecurringExpenseOut])
def list_recurring_expenses(request: HttpRequest) -> list[RecurringExpenseOut]:
    expenses = scoped_queryset(RecurringExpense.objects.all(), space_of(request))
    today = timezone.localdate()
    last_paid = dict(expenses.order_by().annotate(last=Max('payments__due_on')).values_list('id', 'last'))
    paid_on = dict(
        expenses.order_by()
        .annotate(paid=Max('payments__spent_on', filter=month_payments(today)))
        .values_list('id', 'paid')
    )
    return [
        expense_out(
            expense,
            pending_due_on(
                expense.starts_on, Frequency(expense.frequency), expense.tracked_from, last_paid.get(expense.id)
            ),
            paid_on.get(expense.id),
            today,
        )
        for expense in expenses
    ]


@router.post('', response={201: RecurringExpenseOut})
def create_recurring_expense(request: HttpRequest, payload: RecurringExpenseIn) -> Status:
    space = space_of(request)
    today = timezone.localdate()
    with transaction.atomic():
        expense = RecurringExpense.objects.create(owner=space.user, **fields_of(payload, space))
        record_amount(expense, today)
    return Status(201, expense_out(expense, next_payment_of(expense), None, today))


@router.get('/{uuid:expense_id}/amounts', response=list[AmountOut])
def list_amounts(request: HttpRequest, expense_id: UUID) -> list[AmountOut]:
    return [
        AmountOut(
            id=row.id, recorded_on=row.recorded_on, amount_cents=row.amount_cents, currency=Currency(row.currency),
        )
        for row in get_expense(expense_id, space_of(request)).amounts.all()
    ]


@router.patch('/{uuid:expense_id}', response=RecurringExpenseOut)
def update_recurring_expense(
    request: HttpRequest, expense_id: UUID, payload: RecurringExpenseIn
) -> RecurringExpenseOut:
    space = space_of(request)
    today = timezone.localdate()
    with transaction.atomic():
        expense = get_expense(expense_id, space, lock=True)
        amount_before = (expense.amount_cents, expense.currency)
        if (payload.starts_on, payload.frequency) != (expense.starts_on, expense.frequency):
            # Con otra fecha se empieza de nuevo, salvo que sea la del pago vencido: ese se sigue debiendo.
            pending = next_payment_of(expense)
            expense.tracked_from = min(pending, today) if payload.starts_on == pending else today
        for field, value in fields_of(payload, space).items():
            setattr(expense, field, value)
        expense.save(force_update=True)
        if (expense.amount_cents, expense.currency) != amount_before:
            record_amount(expense, today)
    return expense_out(expense, next_payment_of(expense), paid_on_of(expense, today), today)


@router.delete('/{uuid:expense_id}', response={204: None})
def delete_recurring_expense(request: HttpRequest, expense_id: UUID) -> Status:
    get_expense(expense_id, space_of(request)).delete()
    return Status(204, None)


def replace_image(expense: RecurringExpense, content: ContentFile | None) -> None:
    """Va dentro de una transacción, con la fila bloqueada. El archivo anterior se borra al confirmarla."""
    storage, previous = expense.image.storage, expense.image.name
    if content is None:
        expense.image = ''
    else:
        expense.image.save('image.webp', content, save=False)
    expense.save(update_fields=['image'])
    if previous:
        transaction.on_commit(lambda: storage.delete(previous))


# Se sirve por la API y no desde una carpeta pública: solo la ve su titular.
@router.get('/{uuid:expense_id}/image')
def read_image(request: HttpRequest, expense_id: UUID) -> FileResponse:
    expense = get_expense(expense_id, space_of(request))
    if not expense.image:
        raise Http404
    try:
        file = expense.image.open('rb')
    except FileNotFoundError as error:
        raise Http404 from error
    response = FileResponse(file, content_type='image/webp')
    response['Cache-Control'] = 'private, max-age=31536000, immutable'
    return response


@router.post('/{uuid:expense_id}/image', response=RecurringExpenseOut)
def upload_image(request: HttpRequest, expense_id: UUID, image: File[UploadedFile]) -> RecurringExpenseOut:
    space = space_of(request)
    get_expense(expense_id, space)
    try:
        content = square_thumbnail(image)
    except InvalidImage as error:
        raise ValidationError([{'loc': ['file', 'image'], 'msg': str(error), 'type': 'value_error'}]) from error
    with transaction.atomic():
        expense = get_expense(expense_id, space, lock=True)
        replace_image(expense, content)
    today = timezone.localdate()
    return expense_out(expense, next_payment_of(expense), paid_on_of(expense, today), today)


@router.delete('/{uuid:expense_id}/image', response={204: None})
def delete_image(request: HttpRequest, expense_id: UUID) -> Status:
    space = space_of(request)
    with transaction.atomic():
        replace_image(get_expense(expense_id, space, lock=True), None)
    return Status(204, None)
