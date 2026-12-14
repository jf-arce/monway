import { Overlay } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { EXPENSE_FORM, EXPENSES } from "@/features/recurring-expenses/constants"
import type { useRouteOverlay } from "@/hooks/use-route-overlay"

// Si falla algo que el formulario necesita, el diálogo se abre igual y ofrece reintentar
type ExpenseLoadErrorProps = {
  title: string
  overlay: ReturnType<typeof useRouteOverlay>
  onRetry: () => void
  message?: string
}

function ExpenseLoadError({ title, overlay, onRetry, message = EXPENSE_FORM.loadFailed }: ExpenseLoadErrorProps) {
  return (
    <Overlay {...overlay.props} title={title}>
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{message}</p>
        <Button variant="outline" onClick={onRetry}>
          {EXPENSES.retry}
        </Button>
      </div>
    </Overlay>
  )
}

export { ExpenseLoadError }
