import { useQuery } from "@tanstack/react-query"
import { Outlet, useNavigate } from "react-router"
import { ExpensesContent } from "@/app/pages/expenses-content"
import { onboardingPath } from "@/config/paths"
import { StepFrame } from "@/features/onboarding/components/step-frame"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"

const BASE_PATH = onboardingPath("expenses")

function OnboardingExpensesPage() {
  const navigate = useNavigate()
  const expenses = useQuery(recurringExpensesQuery)
  const next = () => void navigate(onboardingPath("income"))

  return (
    <StepFrame step="expenses" canContinue={(expenses.data?.length ?? 0) > 0} onContinue={next} onSkip={next}>
      <ExpensesContent base={BASE_PATH} />
      <Outlet />
    </StepFrame>
  )
}

export { OnboardingExpensesPage }
