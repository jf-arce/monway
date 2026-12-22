import { useLocation, useParams } from "react-router"

// La edición se abre desde Todos y desde Día a día: la pantalla de abajo es lo que va antes del id.
// Los parámetros se conservan, para volver al mismo mes
function useExpenseRoute() {
  const { expenseId = "" } = useParams()
  const { pathname, search } = useLocation()
  const base = pathname.slice(0, pathname.indexOf(`/${expenseId}`))
  return { expenseId, base: { pathname: base, search } }
}

export { useExpenseRoute }
