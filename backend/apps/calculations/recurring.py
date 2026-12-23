from dataclasses import dataclass
from datetime import date, timedelta

from django.db.models import Max, Q, QuerySet, Sum

from apps.expenses.models import Expense
from apps.recurring_expenses.models import Currency, RecurringExpense
from apps.recurring_expenses.recurrence import (
    Frequency,
    add_months,
    next_due_on,
    pending_due_on,
)


@dataclass(frozen=True)
class RecurringMonth:
    pending_ars_cents: int
    pending_usd_cents: int
    paid_ars_cents: int
    paid_usd_cents: int
    # Gastos que vencen y no tienen monto, así que no están en lo pendiente.
    missing_amount_count: int


def month_end(day: date) -> date:
    return add_months(day.replace(day=1), 1) - timedelta(days=1)


def unpaid_count(starts_on: date, frequency: Frequency, first: date, last: date) -> int:
    """Cuántos vencimientos hay desde `first`, que es uno de ellos, hasta `last` inclusive."""
    count = 0
    due = first
    while due <= last:
        count += 1
        due = next_due_on(starts_on, frequency, due + timedelta(days=1))
    return count


def recurring_month(
    recurring: QuerySet[RecurringExpense], expenses: QuerySet[Expense], today: date
) -> RecurringMonth:
    """Lo que falta pagar hasta fin de mes, con lo vencido de antes, y lo que ya se pagó en el mes."""
    first_day = today.replace(day=1)
    last_day = month_end(today)

    pending: dict[str, int] = {Currency.ARS: 0, Currency.USD: 0}
    missing = 0
    for expense in recurring.order_by().annotate(last_paid=Max('payments__due_on')):
        frequency = Frequency(expense.frequency)
        first = pending_due_on(expense.starts_on, frequency, expense.tracked_from, expense.last_paid)
        count = unpaid_count(expense.starts_on, frequency, first, last_day)
        if count == 0:
            continue
        if expense.amount_cents is None:
            missing += 1
        else:
            pending[expense.currency] += expense.amount_cents * count

    paid = expenses.filter(due_on__isnull=False, spent_on__gte=first_day, spent_on__lte=last_day).aggregate(
        ars=Sum('amount_cents', filter=Q(currency=Currency.ARS), default=0),
        usd=Sum('amount_cents', filter=Q(currency=Currency.USD), default=0),
    )

    return RecurringMonth(
        pending_ars_cents=pending[Currency.ARS],
        pending_usd_cents=pending[Currency.USD],
        paid_ars_cents=paid['ars'],
        paid_usd_cents=paid['usd'],
        missing_amount_count=missing,
    )
