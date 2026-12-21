from typing import Annotated, Literal

from django.db import transaction
from django.http import HttpRequest
from django.utils import timezone
from ninja import Router, Schema
from pydantic import ConfigDict, Field

from apps.categories.models import Category
from apps.households.permissions import space_of
from apps.recurring_expenses.amount_history import record_amount
from apps.recurring_expenses.api import field_error
from apps.recurring_expenses.models import AmountKind, Currency, RecurringExpense
from apps.recurring_expenses.recurrence import Frequency, anchor_for_day
from apps.users.models import User

from .models import IncomeSource, MonotributoCategory, TaxProfile, TaxStatus

router = Router()

FEE_EXPENSE_NAME = 'Monotributo'
FEE_EXPENSE_CATEGORY = 'impuestos'

Cents = Annotated[int, Field(strict=True, gt=0, le=10**14)]
DueDay = Annotated[int, Field(strict=True, ge=1, le=31)]


class TaxProfileOut(Schema):
    status: TaxStatus
    category: MonotributoCategory | Literal['']
    fee_cents: int | None
    fee_due_day: int | None
    # La cuota está sumada a los gastos. Si la persona borra ese gasto, vuelve a ser false.
    fee_in_expenses: bool
    no_income: bool


class Body(Schema):
    model_config = ConfigDict(extra='forbid')


class TaxNoneIn(Body):
    status: Literal['none']
    no_income: bool = False


class TaxRegisteredIn(Body):
    status: Literal['registered']


class TaxMonotributoIn(Body):
    status: Literal['monotributo']
    category: MonotributoCategory
    fee_cents: Cents | None = None
    fee_due_day: DueDay | None = None
    add_fee_to_expenses: bool = False


TaxProfileIn = Annotated[TaxNoneIn | TaxRegisteredIn | TaxMonotributoIn, Field(discriminator='status')]


def profile_out(profile: TaxProfile | None) -> TaxProfileOut:
    if profile is None:
        return TaxProfileOut(
            status=TaxStatus.NONE, category='', fee_cents=None, fee_due_day=None, fee_in_expenses=False,
            no_income=False,
        )
    return TaxProfileOut(
        status=TaxStatus(profile.status),
        category=MonotributoCategory(profile.category) if profile.category else '',
        fee_cents=profile.fee_cents,
        fee_due_day=profile.fee_due_day,
        fee_in_expenses=profile.fee_expense_id is not None,
        no_income=profile.no_income,
    )


@router.get('', response=TaxProfileOut)
def get_tax_profile(request: HttpRequest) -> TaxProfileOut:
    return profile_out(TaxProfile.objects.filter(owner=space_of(request).user).first())


def sync_fee_expense(profile: TaxProfile, payload: TaxProfileIn, user: User) -> RecurringExpense | None:
    """Deja como mucho un gasto de la cuota: lo crea, lo actualiza o lo quita según el pedido."""
    wants_fee = isinstance(payload, TaxMonotributoIn) and payload.add_fee_to_expenses
    expense = profile.fee_expense
    if not wants_fee or profile.fee_cents is None or profile.fee_due_day is None:
        return None

    if expense is None:
        expense = RecurringExpense.objects.create(
            owner=user,
            name=FEE_EXPENSE_NAME,
            category=Category.objects.get(slug=FEE_EXPENSE_CATEGORY),
            amount_kind=AmountKind.FIXED,
            amount_cents=profile.fee_cents,
            currency=Currency.ARS,
            frequency=Frequency.MONTHLY,
            starts_on=anchor_for_day(profile.fee_due_day, timezone.localdate()),
        )
        record_amount(expense, timezone.localdate())
        return expense

    # El perfil manda sobre estos campos: si la persona los cambió desde Gastos, se restablecen.
    # El medio y el débito se respetan.
    amount_before = (expense.amount_cents, expense.currency)
    expense.amount_kind = AmountKind.FIXED
    expense.amount_cents = profile.fee_cents
    expense.currency = Currency.ARS
    expense.frequency = Frequency.MONTHLY
    # Si el día no cambió se conserva la fecha original, que puede tener otro mes.
    if expense.starts_on.day != profile.fee_due_day:
        expense.starts_on = anchor_for_day(profile.fee_due_day, timezone.localdate())
        expense.tracked_from = timezone.localdate()
    expense.save(update_fields=['amount_kind', 'amount_cents', 'currency', 'frequency', 'starts_on', 'tracked_from'])
    if (expense.amount_cents, expense.currency) != amount_before:
        record_amount(expense, timezone.localdate())
    return expense


@router.put('', response=TaxProfileOut)
def save_tax_profile(request: HttpRequest, payload: TaxProfileIn) -> TaxProfileOut:
    user = space_of(request).user
    if isinstance(payload, TaxMonotributoIn) and payload.add_fee_to_expenses and (
        payload.fee_cents is None or payload.fee_due_day is None
    ):
        raise field_error('add_fee_to_expenses', 'Para sumar la cuota a tus gastos escribí el importe y el día.')

    with transaction.atomic():
        # Mismo bloqueo por titular que al crear un ingreso: sin él, un alta que cruza con este PUT
        # podría dejar `no_income` marcado con ingresos cargados.
        User.objects.select_for_update().get(pk=user.pk)
        profile, _ = TaxProfile.objects.get_or_create(owner=user)
        if isinstance(payload, TaxNoneIn) and payload.no_income and IncomeSource.objects.filter(owner=user).exists():
            raise field_error('no_income', 'Para marcar que no tenés ingresos propios, primero quitá los que cargaste.')

        previous_expense = profile.fee_expense
        profile.status = payload.status
        profile.no_income = payload.no_income if isinstance(payload, TaxNoneIn) else False
        if isinstance(payload, TaxMonotributoIn):
            profile.category = payload.category
            profile.fee_cents = payload.fee_cents
            profile.fee_due_day = payload.fee_due_day
        else:
            profile.category = ''
            profile.fee_cents = None
            profile.fee_due_day = None

        profile.fee_expense = sync_fee_expense(profile, payload, user)
        profile.save()
        # El gasto se borra después de guardar el perfil, que ya no lo referencia.
        if previous_expense is not None and profile.fee_expense_id != previous_expense.id:
            previous_expense.delete()
    return profile_out(profile)
