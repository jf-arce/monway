from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from django.db import transaction
from django.http import Http404, HttpRequest
from django.utils import timezone
from ninja import Router, Schema, Status
from pydantic import ConfigDict, Field, StringConstraints

from apps.households.permissions import Space, scoped_queryset, space_of
from apps.payment_methods.models import PaymentMethod, PaymentMethodKind
from apps.recurring_expenses.api import Day, field_error
from apps.recurring_expenses.models import Currency
from apps.recurring_expenses.recurrence import Frequency, next_due_on
from apps.users.models import User

from .models import IRREGULAR, IncomeAmountKind, IncomeKind, IncomeSource, TaxProfile

router = Router()

IncomeFrequency = Literal['irregular'] | Frequency
AmountCents = Annotated[int, Field(strict=True, gt=0, le=10**14)]


class Body(Schema):
    model_config = ConfigDict(extra='forbid')

    kind: IncomeKind
    name: Annotated[str, StringConstraints(strip_whitespace=True, max_length=60)] = ''
    currency: Currency = Currency.ARS
    frequency: IncomeFrequency
    starts_on: Day | None = None
    deposit_to_id: UUID | None = None
    has_bonus: bool = False


class FixedIncomeIn(Body):
    amount_kind: Literal['fixed']
    amount_cents: AmountCents


class VariesIncomeIn(Body):
    amount_kind: Literal['varies']
    amount_cents: AmountCents | None = None


IncomeSourceIn = Annotated[FixedIncomeIn | VariesIncomeIn, Field(discriminator='amount_kind')]


class IncomeSourceOut(Schema):
    id: UUID
    kind: IncomeKind
    name: str
    amount_kind: IncomeAmountKind
    amount_cents: int | None
    currency: Currency
    frequency: IncomeFrequency
    starts_on: date | None
    next_due_on: date | None
    deposit_to_id: UUID | None
    has_bonus: bool


def income_out(income: IncomeSource, today: date) -> IncomeSourceOut:
    frequency: IncomeFrequency = 'irregular' if income.frequency == IRREGULAR else Frequency(income.frequency)
    return IncomeSourceOut(
        id=income.id,
        kind=IncomeKind(income.kind),
        name=income.name,
        amount_kind=IncomeAmountKind(income.amount_kind),
        amount_cents=income.amount_cents,
        currency=Currency(income.currency),
        frequency=frequency,
        starts_on=income.starts_on,
        next_due_on=(
            next_due_on(income.starts_on, frequency, today)
            if income.starts_on is not None and isinstance(frequency, Frequency)
            else None
        ),
        deposit_to_id=income.deposit_to_id,
        has_bonus=income.has_bonus,
    )


def fields_of(payload: FixedIncomeIn | VariesIncomeIn, space: Space) -> dict[str, str | int | date | UUID | None]:
    if payload.frequency == IRREGULAR and payload.starts_on is not None:
        raise field_error('starts_on', 'Dejá la fecha vacía si el ingreso no tiene fecha fija.')
    if payload.frequency != IRREGULAR and payload.starts_on is None:
        raise field_error('starts_on', 'Ingresá la fecha del primer cobro.')
    if payload.has_bonus and payload.kind not in (IncomeKind.SALARY, IncomeKind.PENSION):
        raise field_error('has_bonus', 'Solo los sueldos y las jubilaciones pueden tener aguinaldo.')
    if payload.deposit_to_id is not None:
        method = scoped_queryset(PaymentMethod.objects.all(), space).filter(id=payload.deposit_to_id).first()
        if method is None:
            raise field_error('deposit_to_id', 'Elegí un medio de pago válido.')
        if method.kind == PaymentMethodKind.CREDIT_CARD:
            raise field_error('deposit_to_id', 'Una tarjeta de crédito no puede recibir ingresos.')

    return {
        'kind': payload.kind,
        'name': payload.name,
        'amount_kind': payload.amount_kind,
        'amount_cents': payload.amount_cents,
        'currency': payload.currency,
        'frequency': payload.frequency,
        'starts_on': payload.starts_on,
        'deposit_to_id': payload.deposit_to_id,
        'has_bonus': payload.has_bonus,
    }


def get_income(income_id: UUID, space: Space) -> IncomeSource:
    income = scoped_queryset(IncomeSource.objects.all(), space).filter(id=income_id).first()
    if income is None:
        raise Http404
    return income


@router.get('', response=list[IncomeSourceOut])
def list_income_sources(request: HttpRequest) -> list[IncomeSourceOut]:
    today = timezone.localdate()
    return [income_out(income, today) for income in scoped_queryset(IncomeSource.objects.all(), space_of(request))]


@router.post('', response={201: IncomeSourceOut})
def create_income_source(request: HttpRequest, payload: IncomeSourceIn) -> Status:
    space = space_of(request)
    user = space.user
    with transaction.atomic():
        User.objects.select_for_update().get(pk=user.pk)
        income = IncomeSource.objects.create(owner=user, **fields_of(payload, space))
        TaxProfile.objects.filter(owner=user, no_income=True).update(no_income=False)
    return Status(201, income_out(income, timezone.localdate()))


@router.patch('/{uuid:income_id}', response=IncomeSourceOut)
def update_income_source(request: HttpRequest, income_id: UUID, payload: IncomeSourceIn) -> IncomeSourceOut:
    space = space_of(request)
    income = get_income(income_id, space)
    for field, value in fields_of(payload, space).items():
        setattr(income, field, value)
    income.save(force_update=True)
    return income_out(income, timezone.localdate())


@router.delete('/{uuid:income_id}', response={204: None})
def delete_income_source(request: HttpRequest, income_id: UUID) -> Status:
    get_income(income_id, space_of(request)).delete()
    return Status(204, None)
