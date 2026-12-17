import { Outlet } from "react-router"
import { useFirstSteps } from "@/app/hooks/use-first-steps"
import { useLeaveOnboarding } from "@/app/hooks/use-leave-onboarding"
import { IncomeContent } from "@/app/pages/income-content"
import { onboardingPath } from "@/config/paths"
import { StepFrame } from "@/features/onboarding/components/step-frame"
import { ONBOARDING } from "@/features/onboarding/constants"

const BASE_PATH = onboardingPath("income")

function OnboardingIncomePage() {
  const { done } = useFirstSteps()
  const { leave, isPending } = useLeaveOnboarding()
  // Llegar a Listo cierra Primeros pasos, haya o no algo cargado
  const next = () => void leave(onboardingPath("done"))

  return (
    <StepFrame step="income" canContinue={done.has("income")} continueLabel={ONBOARDING.finish} busy={isPending} onContinue={next} onSkip={next}>
      <IncomeContent base={BASE_PATH} />
      <Outlet />
    </StepFrame>
  )
}

export { OnboardingIncomePage }
