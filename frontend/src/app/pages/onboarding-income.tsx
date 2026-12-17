import { Outlet, useNavigate } from "react-router"
import { useFirstSteps } from "@/app/hooks/use-first-steps"
import { IncomeContent } from "@/app/pages/income-content"
import { onboardingPath } from "@/config/paths"
import { StepFrame } from "@/features/onboarding/components/step-frame"
import { ONBOARDING } from "@/features/onboarding/constants"

const BASE_PATH = onboardingPath("income")

function OnboardingIncomePage() {
  const navigate = useNavigate()
  const { done } = useFirstSteps()
  const next = () => void navigate(onboardingPath("done"))

  return (
    <StepFrame step="income" canContinue={done.has("income")} continueLabel={ONBOARDING.finish} onContinue={next} onSkip={next}>
      <IncomeContent base={BASE_PATH} />
      <Outlet />
    </StepFrame>
  )
}

export { OnboardingIncomePage }
