from datetime import date

from .models import RecurringExpense, RecurringExpenseAmount


def record_amount(expense: RecurringExpense, today: date) -> None:
    """Suma al historial un importe cambiado a mano. Lo de hoy se reemplaza: corregir un error no es un aumento."""
    by_hand_today = expense.amounts.filter(payment__isnull=True, recorded_on=today)
    previous = expense.amounts.exclude(id__in=by_hand_today.values('id')).first()
    unchanged = previous is not None and (previous.amount_cents, previous.currency) == (
        expense.amount_cents, expense.currency,
    )
    if expense.amount_cents is None or unchanged:
        by_hand_today.delete()
        return
    RecurringExpenseAmount.objects.update_or_create(
        expense=expense,
        recorded_on=today,
        payment=None,
        defaults={'amount_cents': expense.amount_cents, 'currency': expense.currency},
    )
