import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { useFirstSteps } from "@/app/hooks/use-first-steps"
import { PageHeader } from "@/components/page-header"
import { SuccessScreen } from "@/components/success-screen"
import { buttonVariants } from "@/components/ui/button"
import { ONBOARDING_STEPS, onboardingPath, PERSONAL_HOME } from "@/config/paths"
import { incomeSourcesQuery } from "@/features/income/api/income"
import { taxProfileQuery } from "@/features/income/api/tax-profile"
import { TAX } from "@/features/income/constants"
import { incomeTitle } from "@/features/income/utils/income-title"
import { ONBOARDING, STEP_LABELS } from "@/features/onboarding/constants"
import { listNames } from "@/features/onboarding/utils/list-names"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import type { OnboardingStep } from "@/config/paths"
import { Skeleton } from "@/components/ui/skeleton"

function OnboardingDonePage() {
  const { done, isPending, isError } = useFirstSteps()
  const navigate = useNavigate()
  const [confirmed, setConfirmed] = useState(false)
  const methods = useQuery(paymentMethodsQuery)
  const expenses = useQuery(recurringExpensesQuery)
  const incomes = useQuery(incomeSourcesQuery)
  const profile = useQuery(taxProfileQuery)

  // Lo cargado en cada paso, para repasar que esté bien
  const summaries: Record<OnboardingStep, string> = {
    "payment-methods": listNames((methods.data ?? []).map((method) => method.name)),
    expenses: listNames((expenses.data ?? []).map((expense) => expense.name)),
    income: [
      listNames((incomes.data ?? []).map(incomeTitle)),
      profile.data?.status === "monotributo" ? `${TAX.monotributo} (categoría ${profile.data.category})` : undefined,
      profile.data?.status === "registered" ? TAX.registered : undefined,
      profile.data?.status === "none" && profile.data.no_income ? TAX.noIncome : undefined,
    ]
      .filter((part) => part !== undefined && part !== "")
      .join(" · "),
  }
  const pending = ONBOARDING_STEPS.filter((step) => !done.has(step))

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader title={ONBOARDING.doneTitle} subtitle={pending.length > 0 ? ONBOARDING.donePending : ONBOARDING.doneAll} />
      {isError ? (
        <p role="alert">{ONBOARDING.loadFailed}</p>
      ) : isPending ? (
        <Skeleton className="h-48 rounded-xl" aria-busy />
      ) : (
        <ul className="flex flex-col gap-3">
          {ONBOARDING_STEPS.map((step) => {
            const isDone = done.has(step)
            return (
              <li key={step} className="flex min-h-11 items-center justify-between gap-4 rounded-xl border bg-card p-4">
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">{STEP_LABELS[step]}</span>
                  <span className="text-sm text-muted-foreground">{isDone ? summaries[step] || ONBOARDING.stepLoaded : ONBOARDING.stepPending}</span>
                </span>
                <Link to={onboardingPath(step)} className={buttonVariants({ variant: "outline" })}>
                  {isDone ? ONBOARDING.edit : ONBOARDING.complete}{" "}
                  <span className="sr-only">{STEP_LABELS[step]}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <div className="flex sm:justify-end">
        <Link
          to={PERSONAL_HOME}
          className={buttonVariants({ className: "max-sm:w-full" })}
          onClick={(event) => {
            // Con ctrl, cmd o clic del medio se deja que el navegador abra el enlace
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
            event.preventDefault()
            setConfirmed(true)
          }}
        >
          {ONBOARDING.goHome}
        </Link>
      </div>
      {confirmed && (
        <SuccessScreen title={ONBOARDING.doneTitle} announcement={ONBOARDING.doneAnnouncement} onDone={() => void navigate(PERSONAL_HOME, { viewTransition: true })} />
      )}
    </div>
  )
}

export { OnboardingDonePage }
