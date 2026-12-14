import { useMutation, useQueryClient } from "@tanstack/react-query"
import { saveTaxProfile, type TaxProfileBody, taxProfileQuery } from "@/features/income/api/tax-profile"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"

// La cuota del monotributo vive en los gastos: al guardar la condición también hay que refrescarlos
function useSaveTaxProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: TaxProfileBody) => saveTaxProfile(body),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: taxProfileQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: recurringExpensesQuery.queryKey }),
      ]),
  })
}

export { useSaveTaxProfile }
