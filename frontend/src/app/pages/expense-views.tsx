import { useLocation, useNavigate } from "react-router"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DAILY_EXPENSES_PATH, keepMonth, PERSONAL, RECURRING_EXPENSES_PATH, spacePath } from "@/config/paths"
import { DAILY } from "@/features/expenses/constants"

const VIEWS = {
  all: { path: spacePath(PERSONAL, "expenses"), label: DAILY.all },
  daily: { path: DAILY_EXPENSES_PATH, label: DAILY.daily },
  recurring: { path: RECURRING_EXPENSES_PATH, label: DAILY.recurring },
}

type ExpenseView = keyof typeof VIEWS

const isView = (value: string): value is ExpenseView => value in VIEWS

// Las vistas de Gastos en Personal. Cada una es una ruta
function ExpenseViews({ current }: { current: ExpenseView }) {
  const navigate = useNavigate()
  const { search } = useLocation()

  return (
    <Tabs
      value={current}
      onValueChange={(next: string) => {
        if (isView(next)) void navigate({ pathname: VIEWS[next].path, search: keepMonth(search) })
      }}
    >
      <TabsList aria-label={DAILY.views} className="w-full sm:w-96">
        {Object.entries(VIEWS).map(([value, view]) => (
          <TabsTrigger key={value} value={value}>
            {view.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

export { ExpenseViews }
export type { ExpenseView }
