import { useQuery } from "@tanstack/react-query"
import type { OnboardingStep } from "@/config/paths"
import { incomeSourcesQuery } from "@/features/income/api/income"
import { taxProfileQuery } from "@/features/income/api/tax-profile"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"

type FirstSteps = {
  // Los pasos hechos no se guardan: se deducen de lo que ya está cargado
  done: ReadonlySet<OnboardingStep>
  isPending: boolean
  // Con un error, lo que falta puede ser por no haber cargado y no por no estar hecho
  isError: boolean
}

function useFirstSteps(): FirstSteps {
  const methods = useQuery(paymentMethodsQuery)
  const expenses = useQuery(recurringExpensesQuery)
  const incomes = useQuery(incomeSourcesQuery)
  const profile = useQuery(taxProfileQuery)

  const done = new Set<OnboardingStep>()
  if (methods.data && methods.data.length > 0) done.add("payment-methods")
  if (expenses.data && expenses.data.length > 0) done.add("expenses")
  // Declarar es cargar un ingreso, elegir una condición fiscal o indicar que no hay ingresos propios
  const declared = (incomes.data?.length ?? 0) > 0 || (profile.data !== undefined && (profile.data.status !== "none" || profile.data.no_income))
  if (declared) done.add("income")

  return {
    done,
    isPending: methods.isPending || expenses.isPending || incomes.isPending || profile.isPending,
    isError: methods.isError || expenses.isError || incomes.isError || profile.isError,
  }
}

export { useFirstSteps }
