import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { PERSONAL } from "@/config/paths"
import {
  deleteExpense,
  EXPENSES_KEY,
  fxRatesQuery,
  payRecurringExpense,
  type RecurringPaymentBody,
} from "@/features/expenses/api/expenses"
import { RECURRING_PAYMENT, UNDO_TOAST_MS } from "@/features/expenses/constants"
import { paymentNote } from "@/features/expenses/utils/payment-note"
import { sourceFor, suggestedRate } from "@/features/expenses/utils/rates"
import { type RecurringExpense, recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"

// Pagar un gasto que se repite toca las dos listas: crea un gasto y corre el próximo vencimiento
function useRecurringPayment() {
  const queryClient = useQueryClient()
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: [EXPENSES_KEY] }),
      queryClient.invalidateQueries({ queryKey: recurringExpensesQuery.queryKey }),
    ])
  const payment = useMutation({
    mutationFn: ({ id, body }: { id: string; body: RecurringPaymentBody }) => payRecurringExpense(id, body),
    // También si falla: puede ser que ya estuviera pagado desde otro lado
    onSettled: refresh,
  })

  async function undo(paymentId: string) {
    try {
      await deleteExpense(PERSONAL, paymentId)
      toast.success(RECURRING_PAYMENT.undone)
    } catch {
      toast.error(RECURRING_PAYMENT.undoFailed)
    }
    await refresh()
  }

  async function pay(expense: RecurringExpense, body: RecurringPaymentBody) {
    const { id } = await payment.mutateAsync({ id: expense.id, body })
    toast.success(RECURRING_PAYMENT.saved(expense.name), {
      duration: UNDO_TOAST_MS,
      action: { label: RECURRING_PAYMENT.undo, onClick: () => void undo(id) },
    })
  }

  // Con el monto y el medio de siempre, el día del vencimiento
  async function payAsUsual(expense: RecurringExpense, methodKind: string | undefined) {
    if (expense.amount_cents === null) throw new Error("Falta el monto del pago")
    const common = {
      amount_cents: expense.amount_cents,
      category_id: expense.category_id,
      payment_method_id: expense.payment_method_id,
      note: paymentNote(expense.name),
      spent_on: expense.next_due_on,
      due_on: expense.next_due_on,
      is_one_off: false,
    }
    if (expense.currency === "ARS") return pay(expense, { ...common, currency: "ARS" })
    const rate = suggestedRate(await queryClient.fetchQuery(fxRatesQuery(expense.next_due_on)), sourceFor(methodKind))
    if (!rate) throw new Error("Falta la cotización de ese día")
    return pay(expense, { ...common, currency: "USD", fx_rate: Number(rate.sell), fx_source: rate.source })
  }

  return { pay, payAsUsual }
}

export { useRecurringPayment }
