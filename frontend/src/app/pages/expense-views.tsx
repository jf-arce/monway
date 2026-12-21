import { useNavigate } from "react-router"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { dailyExpensesPath, PERSONAL, recurringExpensesPath } from "@/config/paths"
import { DAILY } from "@/features/expenses/constants"

const VIEWS = {
  fixed: { path: recurringExpensesPath("fixed"), label: DAILY.fixed },
  variable: { path: recurringExpensesPath("variable"), label: DAILY.variable },
  daily: { path: dailyExpensesPath(PERSONAL), label: DAILY.daily },
}

// Las tres vistas de Gastos en Personal. Cada una es una ruta
function ExpenseViews({ current }: { current: keyof typeof VIEWS }) {
  const navigate = useNavigate()

  return (
    <Tabs
      value={current}
      onValueChange={(next: string) => {
        if (next === "fixed" || next === "variable" || next === "daily") void navigate(VIEWS[next].path)
      }}
    >
      <TabsList aria-label={DAILY.views} className="w-full sm:w-80">
        <TabsTrigger value="fixed">{VIEWS.fixed.label}</TabsTrigger>
        <TabsTrigger value="variable">{VIEWS.variable.label}</TabsTrigger>
        <TabsTrigger value="daily">{VIEWS.daily.label}</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

export { ExpenseViews }
