import re
from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from typing import Annotated, Literal
from uuid import UUID, uuid4

from django.db import transaction
from django.db.models import QuerySet
from django.http import Http404, HttpRequest
from django.utils import timezone
from ninja import Query, Router, Schema, Status
from pydantic import AfterValidator, ConfigDict, Field, StringConstraints

from apps.calculations.month import month_expenses, month_totals
from apps.categories.models import Category
from apps.households.models import MemberStatus, Role
from apps.households.permissions import (
    ROLE_RANK,
    Space,
    lock_actor,
    require_role,
    scoped_queryset,
    space_of,
)
from apps.payment_methods.models import (
    FULL_NUMBER_DIGITS,
    FULL_NUMBER_MESSAGE,
    PaymentMethod,
    PaymentMethodKind,
)
from apps.recurring_expenses.api import Day, field_error
from apps.recurring_expenses.images import image_url
from apps.recurring_expenses.models import Currency
from apps.users.models import User

from .models import (
    MAX_INSTALLMENTS,
    MIN_INSTALLMENTS,
    NOTE_MAX_LENGTH,
    Expense,
    FxSource,
    InstallmentPlan,
)
from .recurring_payments import correct_amount, lock_recurring, revert_amount

router = Router()

MAX_CENTS = 10**14
FIRST_DAY = date(2000, 1, 1)
# En una nota puede haber varios números sueltos: solo se rechaza uno seguido, con o sin espacios y guiones.
FULL_NUMBER = re.compile(rf'\d(?:[ -]?\d){{{FULL_NUMBER_DIGITS - 1},}}')


def check_note(value: str) -> str:
    if FULL_NUMBER.search(value):
        raise ValueError(FULL_NUMBER_MESSAGE)
    return value


class Body(Schema):
    model_config = ConfigDict(extra='forbid')

    # Solo se usa en el alta: repetirla con el mismo valor devuelve el gasto que ya existe.
    client_id: UUID | None = None
    amount_cents: Annotated[int, Field(strict=True, gt=0, le=MAX_CENTS)]
    category_id: UUID
    spent_on: Day
    note: Annotated[
        str, StringConstraints(strip_whitespace=True, max_length=NOTE_MAX_LENGTH), AfterValidator(check_note)
    ] = ''
    payment_method_id: UUID | None = None
    installments: Annotated[int, Field(ge=MIN_INSTALLMENTS, le=MAX_INSTALLMENTS)] | None = None
    # Solo en un hogar. Sin valor, el alta usa a quien carga y la edición deja a quien estaba.
    paid_by_id: UUID | None = None
    is_one_off: bool = False


class ArsExpenseIn(Body):
    currency: Literal['ARS']


class UsdExpenseIn(Body):
    currency: Literal['USD']
    fx_rate: Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=4)]
    fx_source: FxSource


ExpenseIn = Annotated[ArsExpenseIn | UsdExpenseIn, Field(discriminator='currency')]


class ExpenseMethodOut(Schema):
    id: UUID
    kind: PaymentMethodKind
    name: str
    provider: str
    bank: str


class PayerOut(Schema):
    id: UUID
    name: str


class ExpenseOut(Schema):
    id: UUID
    amount_cents: int
    currency: Currency
    fx_rate: Decimal | None
    fx_source: FxSource | None
    amount_ars_cents: int
    category_id: UUID
    spent_on: date
    note: str
    # Va completo porque en un hogar los demás no pueden pedir los medios de quien lo cargó.
    payment_method: ExpenseMethodOut | None
    installments: int | None
    paid_by: PayerOut | None
    is_one_off: bool
    # Paga un gasto recurrente. Solo lo sabe quien lo cargó, porque esos gastos son de Personal.
    is_recurring_payment: bool
    # La imagen del recurrente que paga. Es personal: en un hogar no viene.
    image_url: str | None
    is_mine: bool
    can_edit: bool


class MonthExpenseOut(ExpenseOut):
    # Qué cuota toca este mes, vacío si no es en cuotas.
    installment: int | None
    # Lo que cuenta en el mes, en la moneda del gasto y en pesos.
    month_cents: int
    month_ars_cents: int


class MonthOut(Schema):
    expenses: list[MonthExpenseOut]
    total_ars_cents: int
    # Vacío si no es el mes en curso.
    today_ars_cents: int | None
    # La separación por tipo va solo en Personal: en un hogar la marca la ve quien cargó el gasto.
    daily_ars_cents: int | None
    recurring_ars_cents: int | None
    today_daily_ars_cents: int | None


def payer_out(user: User) -> PayerOut:
    return PayerOut(id=user.id, name=f'{user.first_name} {user.last_name}'.strip() or user.email)


def expense_out(expense: Expense, space: Space) -> ExpenseOut:
    method = expense.payment_method
    is_mine = expense.owner_id == space.user.id
    plan = plan_of(expense)
    return ExpenseOut(
        id=expense.id,
        amount_cents=expense.amount_cents,
        currency=Currency(expense.currency),
        fx_rate=expense.fx_rate,
        fx_source=FxSource(expense.fx_source) if expense.fx_source else None,
        amount_ars_cents=expense.amount_ars_cents,
        category_id=expense.category_id,
        spent_on=expense.spent_on,
        note=expense.note,
        payment_method=None if method is None else ExpenseMethodOut(
            id=method.id,
            kind=PaymentMethodKind(method.kind),
            name=method.name,
            provider=method.provider,
            bank=method.bank,
        ),
        installments=plan.count if plan else None,
        paid_by=payer_out(expense.paid_by) if expense.paid_by else None,
        is_one_off=expense.is_one_off,
        is_recurring_payment=is_mine and expense.due_on is not None,
        image_url=recurring_image_url(expense, space) if is_mine else None,
        is_mine=is_mine,
        can_edit=space.role is None or ROLE_RANK[space.role] >= ROLE_RANK[min_role_to_edit(is_mine)],
    )


def recurring_image_url(expense: Expense, space: Space) -> str | None:
    recurring = expense.recurring_expense
    if space.household is not None or recurring is None:
        return None
    return image_url(recurring.id, recurring.image.name)


def plan_of(expense: Expense) -> InstallmentPlan | None:
    return getattr(expense, 'installment_plan', None)


def min_role_to_edit(is_mine: bool) -> Role:
    return Role.MEMBER if is_mine else Role.ADMIN


def expenses_of(space: Space) -> QuerySet[Expense]:
    return scoped_queryset(
        Expense.objects.select_related('payment_method', 'paid_by', 'installment_plan', 'recurring_expense'), space
    )


def get_expense(expense_id: UUID, space: Space) -> Expense:
    expense = expenses_of(space).filter(id=expense_id).first()
    if expense is None:
        raise Http404
    return expense


def lock_expense(expense_id: UUID, space: Space) -> Expense:
    """El gasto con la fila bloqueada, si quien actúa lo puede cambiar. Va dentro de una transacción."""
    require_role(space, Role.MEMBER)
    expense = expenses_of(space).select_for_update(of=('self',)).filter(id=expense_id).first()
    if expense is None:
        raise Http404
    if space.household is not None:
        lock_actor(space, min_role_to_edit(expense.owner_id == space.user.id))
    return expense


def payer_id_of(payload: Body, space: Space, expense: Expense | None) -> UUID | None:
    if space.household is None:
        if payload.paid_by_id is not None:
            raise field_error('paid_by_id', 'En Personal no se elige quién pagó.')
        return None
    if payload.paid_by_id is None:
        return expense.paid_by_id if expense else space.user.id
    # Quien ya figuraba puede haber salido del hogar: editar otra cosa no tiene que obligar a cambiarlo.
    if expense is not None and payload.paid_by_id == expense.paid_by_id:
        return payload.paid_by_id
    if not space.household.members.filter(user_id=payload.paid_by_id, status=MemberStatus.ACTIVE).exists():
        raise field_error('paid_by_id', 'Elegí a un miembro del hogar.')
    return payload.paid_by_id


def method_of(
    payload: Body, space: Space, expense: Expense | None, payer_id: UUID | None
) -> PaymentMethod | None:
    if payload.payment_method_id is None:
        return None
    owner_id = expense.owner_id if expense else space.user.id
    if payer_id is not None and payer_id != owner_id:
        raise field_error('payment_method_id', 'Si pagó otra persona, el gasto va sin medio de pago.')
    if expense is not None and payload.payment_method_id == expense.payment_method_id:
        return expense.payment_method
    # Los medios son de Personal también cuando el gasto es de un hogar.
    method = None
    if owner_id == space.user.id:
        mine = scoped_queryset(PaymentMethod.objects.all(), Space(user=space.user))
        method = mine.filter(id=payload.payment_method_id).first()
    if method is None:
        raise field_error('payment_method_id', 'Elegí un medio de pago válido.')
    return method


def amount_fields(payload: ArsExpenseIn | UsdExpenseIn) -> dict[str, object]:
    if isinstance(payload, ArsExpenseIn):
        return {'amount_ars_cents': payload.amount_cents, 'fx_rate': None, 'fx_source': ''}
    in_pesos = int((payload.amount_cents * payload.fx_rate).quantize(Decimal(1), rounding=ROUND_HALF_UP))
    if not 0 < in_pesos <= MAX_CENTS:
        raise field_error('fx_rate', 'Revisá el importe y la cotización.')
    return {'amount_ars_cents': in_pesos, 'fx_rate': payload.fx_rate, 'fx_source': payload.fx_source}


def fields_of(
    payload: ArsExpenseIn | UsdExpenseIn, space: Space, expense: Expense | None = None
) -> dict[str, object]:
    if not FIRST_DAY <= payload.spent_on <= timezone.localdate():
        raise field_error('spent_on', 'La fecha tiene que ser de hoy o anterior.')
    if not Category.objects.filter(id=payload.category_id).exists():
        raise field_error('category_id', 'Elegí una categoría válida.')
    payer_id = payer_id_of(payload, space, expense)
    method = method_of(payload, space, expense, payer_id)
    if payload.installments and (method is None or method.kind != PaymentMethodKind.CREDIT_CARD):
        raise field_error('installments', 'Las cuotas son solo para tarjetas de crédito.')
    return {
        'amount_cents': payload.amount_cents,
        'currency': payload.currency,
        **amount_fields(payload),
        'category_id': payload.category_id,
        'spent_on': payload.spent_on,
        'note': payload.note,
        'payment_method': method,
        'paid_by_id': payer_id,
        # Lo que se repite siempre es habitual.
        'is_one_off': payload.is_one_off and (expense is None or expense.due_on is None),
    }


def save_plan(expense: Expense, count: int | None) -> None:
    if count is None:
        InstallmentPlan.objects.filter(expense=expense).delete()
        return
    # La primera cuota va en el mes de la compra, sin mirar el cierre de la tarjeta.
    InstallmentPlan.objects.update_or_create(
        expense=expense, defaults={'count': count, 'first_month': expense.spent_on.replace(day=1)}
    )


@router.get('', response=MonthOut)
def list_expenses(
    request: HttpRequest, month: Annotated[str, Query(pattern=r'^20\d{2}-(0[1-9]|1[0-2])$')]
) -> MonthOut:
    space = space_of(request)
    first_day = date.fromisoformat(f'{month}-01')
    rows = month_expenses(expenses_of(space), first_day)
    totals = month_totals(rows, first_day, timezone.localdate())
    personal = space.household is None
    return MonthOut(
        expenses=[
            MonthExpenseOut(
                **expense_out(row.expense, space).model_dump(),
                installment=row.installment,
                month_cents=row.cents,
                month_ars_cents=row.ars_cents,
            )
            for row in rows
        ],
        total_ars_cents=totals.total,
        today_ars_cents=totals.today,
        daily_ars_cents=totals.daily if personal else None,
        recurring_ars_cents=totals.recurring if personal else None,
        today_daily_ars_cents=totals.today_daily if personal else None,
    )


@router.post('', response={200: ExpenseOut, 201: ExpenseOut})
def create_expense(request: HttpRequest, payload: ExpenseIn) -> Status:
    space = space_of(request)
    require_role(space, Role.MEMBER)
    client_id = payload.client_id or uuid4()
    with transaction.atomic():
        if space.household is not None:
            lock_actor(space, Role.MEMBER)
        repeated = expenses_of(space).filter(owner=space.user, client_id=client_id).first()
        if repeated is not None:
            return Status(200, expense_out(repeated, space))
        expense, created = Expense.objects.get_or_create(
            owner=space.user,
            client_id=client_id,
            defaults={**fields_of(payload, space), 'household': space.household},
        )
        if created:
            save_plan(expense, payload.installments)
    # Un `client_id` repetido puede ser de un gasto que ya se pasó a otro espacio: ahí no se muestra.
    return Status(201 if created else 200, expense_out(get_expense(expense.id, space), space))


@router.get('/{uuid:expense_id}', response=ExpenseOut)
def read_expense(request: HttpRequest, expense_id: UUID) -> ExpenseOut:
    space = space_of(request)
    return expense_out(get_expense(expense_id, space), space)


@router.patch('/{uuid:expense_id}', response=ExpenseOut)
def update_expense(request: HttpRequest, expense_id: UUID, payload: ExpenseIn) -> ExpenseOut:
    space = space_of(request)
    with transaction.atomic():
        expense = lock_expense(expense_id, space)
        amount_before = (expense.amount_cents, expense.currency)
        for field, value in fields_of(payload, space, expense).items():
            setattr(expense, field, value)
        expense.save(force_update=True)
        if (expense.amount_cents, expense.currency) != amount_before:
            recurring = lock_recurring(expense)
            if recurring is not None:
                correct_amount(recurring, expense, amount_before[0])
        save_plan(expense, payload.installments)
    return expense_out(get_expense(expense.id, space), space)


@router.delete('/{uuid:expense_id}', response={204: None})
def delete_expense(request: HttpRequest, expense_id: UUID) -> Status:
    space = space_of(request)
    with transaction.atomic():
        expense = lock_expense(expense_id, space)
        recurring = lock_recurring(expense)
        if recurring is not None:
            revert_amount(recurring, expense)
        expense.delete()
    return Status(204, None)
