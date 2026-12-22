import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useLocation } from "react-router"
import { toast } from "sonner"
import { useExpenseOptions } from "@/app/hooks/use-expense-options"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { toMethodOptions } from "@/app/pages/method-options"
import { Overlay } from "@/components/overlay"
import { copyOf, withoutNew } from "@/config/paths"
import { expenseQuery } from "@/features/expenses/api/expenses"
import { ExpenseForm } from "@/features/expenses/components/expense-form"
import { EXPENSE_FORM, UNDO_TOAST_MS } from "@/features/expenses/constants"
import { useExpenseActions } from "@/features/expenses/hooks/use-expense-actions"
import { copyValues } from "@/features/expenses/utils/to-values"
import { toBody } from "@/features/expenses/utils/to-body"
import { spaceQuery } from "@/features/households/api/households"
import { useRouteOverlay } from "@/hooks/use-route-overlay"
import { useSpace } from "@/hooks/use-space"

// `randomUUID` no existe si se entra por http desde otro equipo, por ejemplo al probar en el celular
const newClientId = () => ("randomUUID" in crypto ? crypto.randomUUID() : undefined)

// Se abre sobre cualquier pantalla y carga en el espacio activo
function AddExpenseOverlay() {
  const space = useSpace()
  const { pathname, search } = useLocation()
  const overlay = useRouteOverlay({ pathname, search: withoutNew(search) }, { replace: true })
  const spaceInfo = useQuery(spaceQuery(space))
  const options = useExpenseOptions(space)
  const copy = copyOf(search)
  const source = useQuery({ ...expenseQuery(space, copy?.id ?? ""), enabled: !!copy })
  const { create, remove } = useExpenseActions(space)
  // El mismo en cada intento: reintentar un guardado que sí había llegado no lo repite
  const [clientId] = useState(newClientId)

  const title = space.kind === "personal" ? EXPENSE_FORM.newDailyTitle : EXPENSE_FORM.newTitle

  if (options.isError || spaceInfo.isError) {
    return (
      <ExpenseLoadError
        title={title}
        overlay={overlay}
        onRetry={() => void Promise.all([options.refetch(), spaceInfo.refetch()])}
      />
    )
  }
  // El formulario toma sus valores iniciales una sola vez: hasta que lleguen los datos no se muestra
  // Si el gasto de origen no se puede leer, se abre en blanco
  if (copy && source.isPending) return null
  if (!options.isReady || !options.categories || !options.methods || !spaceInfo.data) return null
  const spaceName = spaceInfo.data.name

  async function undo(id: string) {
    try {
      await remove.mutateAsync(id)
      toast.success(EXPENSE_FORM.undone)
    } catch {
      toast.error(EXPENSE_FORM.undoFailed)
    }
  }

  return (
    <Overlay {...overlay.props} title={title}>
      <ExpenseForm
        categories={options.categories}
        methods={toMethodOptions(options.methods)}
        renderAddMethod={(slot) => <AddPaymentMethodDialog {...slot} />}
        payers={options.payers}
        methodPayerId={options.myId}
        initialValues={{
          ...(copy && source.data ? copyValues(source.data, copy.kind === "duplicate") : {}),
          paid_by_id: options.myId ?? "",
        }}
        onSubmit={async (values) => {
          const expense = await create.mutateAsync({ ...toBody(values), client_id: clientId })
          toast.success(EXPENSE_FORM.savedIn(spaceName), {
            duration: UNDO_TOAST_MS,
            action: { label: EXPENSE_FORM.undo, onClick: () => void undo(expense.id) },
          })
          overlay.close()
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { AddExpenseOverlay }
