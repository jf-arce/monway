import { useQuery } from "@tanstack/react-query"
import { useSpace } from "@/hooks/use-space"
import { spaceQuery } from "@/features/households/api/households"

// El rol de solo lectura no carga gastos. Mientras llega el rol, el botón se muestra
function useCanAddExpense() {
  const { data } = useQuery(spaceQuery(useSpace()))
  return data?.role !== "viewer"
}

export { useCanAddExpense }
