import { Check } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { Button, buttonVariants } from "@/components/ui/button"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { EXPENSES } from "@/features/recurring-expenses/constants"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"

type RowPayment = {
  to: string
  // Da por hecho el débito con el monto de siempre
  onConfirmDebit: () => Promise<void>
}

function PaymentActions({ expense, payment }: { expense: RecurringExpense; payment: RowPayment }) {
  const [isSaving, setIsSaving] = useState(false)
  const status = dueStatus(expense)
  const isDebited = status.kind === "debited"

  async function confirmDebit() {
    setIsSaving(true)
    try {
      await payment.onConfirmDebit()
    } finally {
      setIsSaving(false)
    }
  }

  // Si el monto cambia en cada pago hay que escribirlo, así que va al diálogo
  if (isDebited && expense.amount_kind === "fixed") {
    return (
      <>
        <Button
          variant="outline"
          disabled={isSaving}
          aria-busy={isSaving}
          aria-label={EXPENSES.actionAria(EXPENSES.debited, expense.name)}
          onClick={() => void confirmDebit()}
        >
          {EXPENSES.debited}
        </Button>
        <Link
          to={payment.to}
          aria-label={EXPENSES.actionAria(EXPENSES.otherAmount, expense.name)}
          className={buttonVariants({ variant: "outline" })}
        >
          {EXPENSES.otherAmount}
        </Link>
      </>
    )
  }

  const label = isDebited ? EXPENSES.debited : EXPENSES.paid
  return (
    <Link
      to={payment.to}
      aria-label={EXPENSES.actionAria(label, expense.name)}
      className={buttonVariants({ variant: "outline" })}
    >
      {!isDebited && <Check aria-hidden />}
      {label}
    </Link>
  )
}

export { PaymentActions }
export type { RowPayment }
