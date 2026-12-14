import { format, parse } from "date-fns"
import { es } from "date-fns/locale"

// `2027-01-05` se lee como día local: con `new Date(...)` caería el 4 en Argentina
function formatDueDate(day: string, today = new Date()) {
  const date = parse(day, "yyyy-MM-dd", today)
  const withYear = date.getFullYear() !== today.getFullYear()
  return format(date, withYear ? "d MMM yyyy" : "d MMM", { locale: es }).replace(/\./g, "")
}

export { formatDueDate }
