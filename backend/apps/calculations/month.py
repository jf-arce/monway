from dataclasses import dataclass
from datetime import date

from django.db.models import Q, QuerySet

from apps.expenses.models import MAX_INSTALLMENTS, Expense
from apps.recurring_expenses.recurrence import add_months


@dataclass(frozen=True)
class MonthExpense:
    expense: Expense
    # Vacío si no se pagó en cuotas.
    installment: int | None
    # Lo que cuenta en el mes: el gasto entero o la cuota que toca.
    cents: int
    ars_cents: int


def installment_cents(total: int, count: int, number: int) -> int:
    """El importe de una cuota. Los centavos que no se reparten van en la primera."""
    share, rest = divmod(total, count)
    return share + rest if number == 1 else share


def month_expenses(expenses: QuerySet[Expense], month: date) -> list[MonthExpense]:
    """Lo que se gastó en el mes que empieza en `month`: los gastos con esa fecha y las cuotas que caen ahí."""
    next_month = add_months(month, 1)
    rows = []
    for expense in expenses.select_related('installment_plan').filter(
        Q(installment_plan__isnull=True, spent_on__gte=month, spent_on__lt=next_month)
        | Q(
            installment_plan__first_month__lte=month,
            installment_plan__first_month__gt=add_months(month, -MAX_INSTALLMENTS),
        )
    ):
        plan = getattr(expense, 'installment_plan', None)
        if plan is None:
            rows.append(MonthExpense(expense, None, expense.amount_cents, expense.amount_ars_cents))
            continue
        first = plan.first_month
        number = (month.year - first.year) * 12 + month.month - first.month + 1
        if number <= plan.count:
            rows.append(MonthExpense(
                expense,
                number,
                installment_cents(expense.amount_cents, plan.count, number),
                installment_cents(expense.amount_ars_cents, plan.count, number),
            ))
    return rows
