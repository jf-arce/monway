import { differenceInMonths, format, parse, startOfDay } from "date-fns"
import { es } from "date-fns/locale"

// Más cerca que esto, el día y el mes alcanzan para saber de cuándo es
const MONTHS_WITH_YEAR = 6

// `2027-01-05` se lee como día local: con `new Date(...)` caería el 4 en Argentina
function formatDueDate(day: string, today = new Date()) {
  const date = parse(day, "yyyy-MM-dd", today)
  const withYear = Math.abs(differenceInMonths(date, startOfDay(today))) >= MONTHS_WITH_YEAR
  return format(date, withYear ? "d MMM yyyy" : "d MMM", { locale: es }).replace(/\./g, "")
}

export { formatDueDate }
