from typing import Annotated, Literal

from django.db import transaction
from django.db.models import RestrictedError
from django.http import Http404, HttpRequest
from ninja import Router, Schema, Status
from ninja.errors import HttpError
from pydantic import UUID4, AfterValidator, ConfigDict, Field, StringConstraints

from apps.expenses.models import Expense
from apps.households.permissions import scoped_queryset, space_of
from apps.income.models import IncomeSource
from apps.recurring_expenses.models import RecurringExpense

from .models import (
    CASH_NAME,
    DAY_RANGE,
    FULL_NUMBER_MESSAGE,
    NAME_MAX_LENGTH,
    Bank,
    CardBrand,
    PaymentMethod,
    PaymentMethodKind,
    WalletProvider,
    has_full_number,
)

router = Router()


def check_name(value: str) -> str:
    if has_full_number(value):
        raise ValueError(FULL_NUMBER_MESSAGE)
    return value


Name = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=NAME_MAX_LENGTH),
    AfterValidator(check_name),
]
Last4 = Annotated[str, StringConstraints(pattern=r'^(\d{4})?$')]
Day = Annotated[int, Field(ge=DAY_RANGE[0], le=DAY_RANGE[1])]


class PaymentMethodOut(Schema):
    id: UUID4
    kind: PaymentMethodKind
    name: str
    provider: str
    bank: str
    last4: str
    closing_day: int | None
    due_day: int | None


# Con `extra='forbid'` un campo que no corresponde al tipo (un cierre en una cuenta) es un 422.
class Body(Schema):
    model_config = ConfigDict(extra='forbid')


class AccountIn(Body):
    kind: Literal['account']
    name: Name
    bank: Bank | Literal[''] = ''
    last4: Last4 = ''


class WalletIn(Body):
    kind: Literal['wallet']
    name: Name
    provider: WalletProvider | Literal[''] = ''
    last4: Last4 = ''


class CreditCardIn(Body):
    kind: Literal['credit_card']
    name: Name
    provider: CardBrand | Literal[''] = ''
    bank: Bank | Literal[''] = ''
    last4: Last4 = ''
    closing_day: Day | None = None
    due_day: Day | None = None


class CashIn(Body):
    kind: Literal['cash']


PaymentMethodIn = Annotated[AccountIn | WalletIn | CreditCardIn | CashIn, Field(discriminator='kind')]


def method_out(method: PaymentMethod) -> PaymentMethodOut:
    return PaymentMethodOut(
        id=method.id,
        kind=PaymentMethodKind(method.kind),
        name=method.name,
        provider=method.provider,
        bank=method.bank,
        last4=method.last4,
        closing_day=method.closing_day,
        due_day=method.due_day,
    )


def fields_of(payload: AccountIn | WalletIn | CreditCardIn | CashIn) -> dict[str, str | int | None]:
    # Lo que no corresponde al tipo se deja vacío, para que editar no arrastre valores viejos.
    fields: dict[str, str | int | None] = {
        'name': CASH_NAME, 'provider': '', 'bank': '', 'last4': '', 'closing_day': None, 'due_day': None
    }
    if isinstance(payload, CashIn):
        return fields
    fields |= {'name': payload.name, 'last4': payload.last4}
    if isinstance(payload, AccountIn):
        fields['bank'] = payload.bank
    elif isinstance(payload, WalletIn):
        fields['provider'] = payload.provider
    else:
        fields |= {
            'provider': payload.provider,
            'bank': payload.bank,
            'closing_day': payload.closing_day,
            'due_day': payload.due_day,
        }
    return fields


@router.get('', response=list[PaymentMethodOut])
def list_payment_methods(request: HttpRequest) -> list[PaymentMethodOut]:
    space = space_of(request)
    return [method_out(m) for m in scoped_queryset(PaymentMethod.objects.all(), space)]


@router.post('', response={200: PaymentMethodOut, 201: PaymentMethodOut})
def create_payment_method(request: HttpRequest, payload: PaymentMethodIn) -> Status:
    space = space_of(request)
    fields = fields_of(payload)
    if isinstance(payload, CashIn):
        # Repetir el alta de efectivo devuelve el que ya existe.
        method, created = PaymentMethod.objects.get_or_create(
            owner=space.user, kind=PaymentMethodKind.CASH, defaults=fields
        )
        return Status(201 if created else 200, method_out(method))
    method = PaymentMethod.objects.create(owner=space.user, kind=payload.kind, **fields)
    return Status(201, method_out(method))


def get_method(request: HttpRequest, method_id: UUID4) -> PaymentMethod:
    method = scoped_queryset(PaymentMethod.objects.all(), space_of(request)).filter(id=method_id).first()
    if method is None:
        raise Http404
    return method


@router.patch('/{uuid:method_id}', response=PaymentMethodOut)
def update_payment_method(request: HttpRequest, method_id: UUID4, payload: PaymentMethodIn) -> PaymentMethodOut:
    method = get_method(request, method_id)
    if method.kind != payload.kind:
        raise HttpError(409, 'El tipo de un medio de pago no se puede cambiar.')
    for field, value in fields_of(payload).items():
        setattr(method, field, value)
    method.save()
    return method_out(method)


@router.delete('/{uuid:method_id}', response={204: None})
def delete_payment_method(request: HttpRequest, method_id: UUID4) -> Status:
    method = get_method(request, method_id)
    try:
        with transaction.atomic():
            method.delete()
    except RestrictedError as error:
        expenses = sum(isinstance(obj, (RecurringExpense, Expense)) for obj in error.restricted_objects)
        incomes = sum(isinstance(obj, IncomeSource) for obj in error.restricted_objects)
        parts = []
        if expenses:
            parts.append('1 gasto' if expenses == 1 else f'{expenses} gastos')
        if incomes:
            parts.append('1 ingreso' if incomes == 1 else f'{incomes} ingresos')
        verb = 'Lo usa' if expenses + incomes == 1 else 'Lo usan'
        message = f"{verb} {' y '.join(parts)}."
        raise HttpError(409, message) from error
    return Status(204, None)
