from apps.recurring_expenses.models import (
    AmountKind,
    RecurringExpense,
    RecurringExpenseAmount,
)

from .models import Expense


def lock_recurring(payment: Expense) -> RecurringExpense | None:
    if payment.recurring_expense_id is None:
        return None
    return RecurringExpense.objects.select_for_update().filter(id=payment.recurring_expense_id).first()


def apply_amount(recurring: RecurringExpense, payment: Expense) -> None:
    """Lo que se pagó pasa a ser el importe del gasto y queda en su historial. En otra moneda no se comparan."""
    if payment.currency != recurring.currency or payment.amount_cents == recurring.amount_cents:
        return
    latest = recurring.amounts.first()
    RecurringExpenseAmount.objects.create(
        expense=recurring,
        payment=payment,
        amount_cents=payment.amount_cents,
        currency=payment.currency,
        # Nunca antes que el último cambio: el historial va en el orden en que se supo cada importe.
        recorded_on=max(payment.spent_on, latest.recorded_on) if latest else payment.spent_on,
    )
    recurring.amount_cents = payment.amount_cents
    recurring.save(update_fields=['amount_cents'])


def revert_amount(recurring: RecurringExpense, payment: Expense) -> None:
    """Deshace `apply_amount`, salvo que el importe haya vuelto a cambiar después."""
    latest = recurring.amounts.first()
    if latest is None or latest.payment_id != payment.id:
        return
    latest.delete()
    previous = recurring.amounts.first()
    if previous is not None and previous.currency == recurring.currency:
        recurring.amount_cents = previous.amount_cents
    elif recurring.amount_kind == AmountKind.VARIABLE:
        recurring.amount_cents = None
    recurring.save(update_fields=['amount_cents'])


def correct_amount(recurring: RecurringExpense, payment: Expense, amount_before: int) -> None:
    """Editar el importe de un pago corrige lo que ese pago dejó en el historial."""
    latest = recurring.amounts.first()
    own = recurring.amounts.filter(payment=payment)
    if latest is not None and latest.payment_id == payment.id:
        revert_amount(recurring, payment)
        apply_amount(recurring, payment)
    elif not own.exists():
        # Se había pagado lo de siempre: solo importa si es el último pago y nadie cambió el importe después.
        is_last = not recurring.payments.filter(due_on__gt=payment.due_on).exists()
        if is_last and recurring.amount_cents == amount_before:
            apply_amount(recurring, payment)
    elif payment.currency == recurring.currency:
        own.update(amount_cents=payment.amount_cents)
    else:
        own.delete()
