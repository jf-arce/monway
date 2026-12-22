import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowRightLeft, Copy } from "lucide-react"
import { useState } from "react"
import type { To } from "react-router"
import { toast } from "sonner"
import { useDeleteExpense } from "@/app/hooks/use-delete-expense"
import { ActionsMenu, RowActions } from "@/components/actions-menu"
import { Overlay } from "@/components/overlay"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { MovePanel } from "@/features/expenses/components/move-panel"
import { DAILY, MOVE_EXPENSE } from "@/features/expenses/constants"
import { useExpenseActions } from "@/features/expenses/hooks/use-expense-actions"
import { householdsQuery } from "@/features/households/api/households"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { useSpace } from "@/hooks/use-space"

type ExpenseRowActionsProps = {
  expense: MonthExpense
  categoryName: string | undefined
  editTo: To
  // Con esto las acciones van en el menú "⋯" y se suma Duplicar, que abre este destino
  menu?: { duplicateTo: To }
}

// Lo que se puede hacer con una fila: editar, pasar a un hogar y eliminar, y duplicar en el menú
function ExpenseRowActions({ expense, categoryName, editTo, menu }: ExpenseRowActionsProps) {
  const space = useSpace()
  const households = useQuery({ ...householdsQuery, enabled: space.kind === "personal" })
  const queryClient = useQueryClient()
  const { move } = useExpenseActions(space)
  const { removal } = useDeleteExpense(space)
  const [moving, setMoving] = useState(false)
  const [first, ...rest] =
    space.kind === "personal" ? (households.data ?? []).filter((household) => household.role !== "viewer") : []

  if (!expense.can_edit) return null

  const extras = [
    ...(menu && !expense.is_recurring_payment ? [{ label: DAILY.duplicate, icon: Copy, to: menu.duplicateTo }] : []),
    ...(first ? [{ label: MOVE_EXPENSE.title, icon: ArrowRightLeft, onSelect: () => setMoving(true) }] : []),
  ]
  const Actions = menu ? ActionsMenu : RowActions

  return (
    <>
      <Actions
        name={expense.note || (categoryName ?? "")}
        editTo={editTo}
        removal={removal(expense, categoryName)}
        extras={extras}
      />
      {first && (
        <Overlay open={moving} onOpenChange={setMoving} title={MOVE_EXPENSE.title}>
          <MovePanel
            households={[first, ...rest]}
            methodName={expense.payment_method?.name}
            onMove={async (household) => {
              await move.mutateAsync({ id: expense.id, householdId: household.id })
              // Deja de contar en lo pagado de Personal
              if (expense.is_recurring_payment) {
                await queryClient.invalidateQueries({ queryKey: recurringExpensesQuery.queryKey })
              }
              toast.success(MOVE_EXPENSE.moved(household.name))
              setMoving(false)
            }}
            onCancel={() => setMoving(false)}
          />
        </Overlay>
      )}
    </>
  )
}

export { ExpenseRowActions }
