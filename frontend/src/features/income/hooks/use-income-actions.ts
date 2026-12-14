import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  createIncomeSource,
  deleteIncomeSource,
  type IncomeSourceBody,
  incomeSourcesQuery,
  updateIncomeSource,
} from "@/features/income/api/income"

function useIncomeActions() {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: incomeSourcesQuery.queryKey })

  return {
    create: useMutation({ mutationFn: (body: IncomeSourceBody) => createIncomeSource(body), onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: IncomeSourceBody }) => updateIncomeSource(id, body),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => deleteIncomeSource(id), onSuccess: refresh }),
  }
}

export { useIncomeActions }
