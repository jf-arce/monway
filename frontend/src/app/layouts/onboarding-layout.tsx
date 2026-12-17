import { ArrowRight } from "lucide-react"
import { Outlet, useLocation } from "react-router"
import { useFirstSteps } from "@/app/hooks/use-first-steps"
import { useLeaveOnboarding } from "@/app/hooks/use-leave-onboarding"
import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ONBOARDING_STEPS, PERSONAL_HOME } from "@/config/paths"
import { StepList } from "@/features/onboarding/components/step-list"
import { ONBOARDING } from "@/features/onboarding/constants"

function currentStep(pathname: string) {
  return ONBOARDING_STEPS.find((step) => pathname.split("/")[2] === step)
}

function OnboardingLayout() {
  const { pathname } = useLocation()
  const current = currentStep(pathname)
  const { done } = useFirstSteps()
  const { leave, isPending } = useLeaveOnboarding()
  const position = current ? ONBOARDING_STEPS.indexOf(current) + 1 : 0

  return (
    <TooltipProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-8 px-5 py-6 sm:px-8 lg:py-10">
        <header className="flex items-center justify-between gap-4">
          <Logo />
          <Button variant="link" className="text-foreground" disabled={isPending} onClick={() => void leave(PERSONAL_HOME)}>
            {ONBOARDING.later}
            <ArrowRight aria-hidden className="transition-transform group-hover/button:translate-x-1 motion-reduce:transition-none" />
          </Button>
        </header>
        {position > 0 && (
          <p className="text-sm text-muted-foreground tabular-nums lg:hidden">{ONBOARDING.stepOf(position, ONBOARDING_STEPS.length)}</p>
        )}
        <div className="flex flex-1 flex-col gap-8 lg:flex-row lg:gap-12">
          <aside className="hidden w-60 shrink-0 lg:block">
            <StepList current={current} done={done} />
          </aside>
          <main className="@container min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
      <Toaster richColors position="bottom-right" />
    </TooltipProvider>
  )
}

export { OnboardingLayout }
