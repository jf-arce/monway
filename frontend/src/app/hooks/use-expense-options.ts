import { useQuery } from "@tanstack/react-query"
import type { Space } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { membersQuery } from "@/features/households/api/households"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"

// Lo que necesita el formulario de un gasto del día a día. En Personal no hay miembros
function useExpenseOptions(space: Space) {
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const members = useQuery({ ...membersQuery(space), enabled: space.kind === "household" })
  const active = members.data?.filter((member) => member.status === "active")

  return {
    categories: categories.data,
    methods: methods.data,
    payers: active?.map((member) => ({ id: member.user_id, name: member.name || member.email })),
    myId: active?.find((member) => member.is_me)?.user_id,
    isReady: !!categories.data && !!methods.data && (space.kind === "personal" || !!members.data),
    isError: categories.isError || methods.isError || members.isError,
    refetch: () =>
      Promise.all([categories.refetch(), methods.refetch(), ...(space.kind === "household" ? [members.refetch()] : [])]),
  }
}

export { useExpenseOptions }
