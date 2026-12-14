import { Overlay } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { EXPENSE_FORM, EXPENSES } from "@/features/recurring-expenses/constants"
import type { useRouteOverlay } from "@/hooks/use-route-overlay"

// Si falla algo que el formulario necesita, el diálogo se abre igual y ofrece reintentar
function ExpenseLoadError({ title, overlay, onRetry }: { title: string; overlay: ReturnType<typeof useRouteOverlay>; onRetry: () => void }) {
  return (
    <Overlay {...overlay.props} title={title}>
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{EXPENSE_FORM.loadFailed}</p>
        <Button variant="outline" onClick={onRetry}>
          {EXPENSES.retry}
        </Button>
      </div>
    </Overlay>
  )
}

export { ExpenseLoadError }
