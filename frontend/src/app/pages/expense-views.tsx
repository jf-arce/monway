import { useNavigate } from "react-router"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PERSONAL, RECURRING_EXPENSES_PATH, spacePath } from "@/config/paths"
import { DAILY } from "@/features/expenses/constants"

const VIEWS = {
  daily: { path: spacePath(PERSONAL, "expenses"), label: DAILY.daily },
  recurring: { path: RECURRING_EXPENSES_PATH, label: DAILY.recurring },
}

// Las dos vistas de Gastos en Personal. Cada una es una ruta
function ExpenseViews({ current }: { current: keyof typeof VIEWS }) {
  const navigate = useNavigate()

  return (
    <Tabs
      value={current}
      onValueChange={(next: string) => {
        if (next === "daily" || next === "recurring") void navigate(VIEWS[next].path)
      }}
    >
      <TabsList aria-label={DAILY.views} className="w-full sm:w-80">
        <TabsTrigger value="daily">{VIEWS.daily.label}</TabsTrigger>
        <TabsTrigger value="recurring">{VIEWS.recurring.label}</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

export { ExpenseViews }
