import { useQuery } from "@tanstack/react-query"
import { Outlet, useNavigate } from "react-router"
import { PaymentMethodsContent } from "@/app/pages/payment-methods-content"
import { onboardingPath } from "@/config/paths"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { KindCards } from "@/features/payment-methods/components/kind-cards"
import { StepFrame } from "@/features/onboarding/components/step-frame"

const BASE_PATH = onboardingPath("payment-methods")

function OnboardingPaymentMethodsPage() {
  const navigate = useNavigate()
  const methods = useQuery(paymentMethodsQuery)
  const next = () => void navigate(onboardingPath("expenses"))

  return (
    <StepFrame step="payment-methods" canContinue={(methods.data?.length ?? 0) > 0} onContinue={next} onSkip={next}>
      <div className="flex flex-col gap-4">
        {methods.data && <KindCards methods={methods.data} pathFor={(kind) => `${BASE_PATH}/new?${new URLSearchParams({ kind })}`} />}
        <PaymentMethodsContent base={BASE_PATH} />
      </div>
      <Outlet />
    </StepFrame>
  )
}

export { OnboardingPaymentMethodsPage }
