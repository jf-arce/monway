import { useNavigate } from "react-router"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { dailyExpensesPath, PERSONAL, spacePath } from "@/config/paths"
import { DAILY } from "@/features/expenses/constants"

const VIEWS = {
  repeating: { path: spacePath(PERSONAL, "expenses"), label: DAILY.repeating },
  daily: { path: dailyExpensesPath(PERSONAL), label: DAILY.daily },
}

// Las dos vistas de Gastos en Personal. Cada una es una ruta
function ExpenseViews({ current }: { current: keyof typeof VIEWS }) {
  const navigate = useNavigate()

  return (
    <Tabs
      value={current}
      onValueChange={(next: string) => {
        if (next === "repeating" || next === "daily") void navigate(VIEWS[next].path)
      }}
    >
      <TabsList aria-label={DAILY.views} className="w-full sm:w-80">
        <TabsTrigger value="repeating">{VIEWS.repeating.label}</TabsTrigger>
        <TabsTrigger value="daily">{VIEWS.daily.label}</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

export { ExpenseViews }
