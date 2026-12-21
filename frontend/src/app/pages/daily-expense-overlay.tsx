import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowRightLeft, Pencil, Trash2 } from "lucide-react"
import { useState } from "react"
import { Link, Navigate } from "react-router"
import { toast } from "sonner"
import { useExpenseRoute } from "@/app/hooks/use-expense-route"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Overlay, OverlayFooter } from "@/components/overlay"
import { Button, buttonVariants } from "@/components/ui/button"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseQuery } from "@/features/expenses/api/expenses"
import { ExpenseDetail } from "@/features/expenses/components/expense-detail"
import { MovePanel } from "@/features/expenses/components/move-panel"
import { DELETE_EXPENSE, EXPENSE_DETAIL, EXPENSE_FORM, MOVE_EXPENSE } from "@/features/expenses/constants"
import { useExpenseActions } from "@/features/expenses/hooks/use-expense-actions"
import { householdsQuery } from "@/features/households/api/households"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { useRouteOverlay } from "@/hooks/use-route-overlay"
import { useSpace } from "@/hooks/use-space"
import { ApiError } from "@/lib/api-client"
import { formatAmount } from "@/lib/money"

function DailyExpenseOverlay() {
  const space = useSpace()
  const { expenseId, base, edit } = useExpenseRoute()
  const overlay = useRouteOverlay(base)
  const expense = useQuery(expenseQuery(space, expenseId))
  const categories = useQuery(categoriesQuery)
  const households = useQuery({ ...householdsQuery, enabled: space.kind === "personal" })
  const queryClient = useQueryClient()
  const { remove, move } = useExpenseActions(space)
  const [confirming, setConfirming] = useState(false)
  const [moving, setMoving] = useState(false)

  // Un id mal escrito da 422 y uno ajeno o borrado, 404
  if (expense.error instanceof ApiError && [404, 422].includes(expense.error.status)) return <Navigate to={base} replace />
  if (expense.isError || categories.isError) {
    return (
      <ExpenseLoadError
        title={EXPENSE_DETAIL.title}
        message={EXPENSE_FORM.loadFailed}
        overlay={overlay}
        onRetry={() => void Promise.all([expense.refetch(), categories.refetch()])}
      />
    )
  }
  if (!expense.data || !categories.data) return null

  const { data } = expense
  const categoryName = categories.data.find((category) => category.id === data.category_id)?.name
  const [first, ...rest] =
    space.kind === "personal" ? (households.data ?? []).filter((household) => household.role !== "viewer") : []

  return (
    <Overlay {...overlay.props} title={EXPENSE_DETAIL.title}>
      <ExpenseDetail expense={data} categoryName={categoryName} />
      {data.can_edit && (
        <OverlayFooter>
          <Link to={edit} replace className={buttonVariants({ size: "lg" })}>
            <Pencil aria-hidden />
            {EXPENSE_DETAIL.edit}
          </Link>
          {first && (
            <Button variant="outline" size="lg" onClick={() => setMoving(true)}>
              <ArrowRightLeft aria-hidden />
              {EXPENSE_DETAIL.move}
            </Button>
          )}
          <Button variant="destructive" size="lg" className="lg:mr-auto" onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden />
            {EXPENSE_DETAIL.remove}
          </Button>
        </OverlayFooter>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={DELETE_EXPENSE.title}
        description={[
          DELETE_EXPENSE.description(data.note || (categoryName ?? ""), formatAmount(data.amount_cents, data.currency)),
          data.is_recurring_payment && DELETE_EXPENSE.recurringPayment,
        ]
          .filter(Boolean)
          .join(" ")}
        confirmLabel={DELETE_EXPENSE.confirm}
        cancelLabel={DELETE_EXPENSE.cancel}
        onConfirm={async () => {
          await remove.mutateAsync(data.id)
          if (data.is_recurring_payment) await queryClient.invalidateQueries({ queryKey: recurringExpensesQuery.queryKey })
          toast.success(DELETE_EXPENSE.deleted)
          overlay.close()
        }}
        errorMessage={() => DELETE_EXPENSE.failed}
      />
      {first && (
        <Overlay open={moving} onOpenChange={setMoving} title={MOVE_EXPENSE.title}>
          <MovePanel
            households={[first, ...rest]}
            methodName={data.payment_method?.name}
            onMove={async (household) => {
              await move.mutateAsync({ id: data.id, householdId: household.id })
              toast.success(MOVE_EXPENSE.moved(household.name))
              setMoving(false)
              overlay.close()
            }}
            onCancel={() => setMoving(false)}
          />
        </Overlay>
      )}
    </Overlay>
  )
}

export { DailyExpenseOverlay }
