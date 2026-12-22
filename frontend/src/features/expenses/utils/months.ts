import { addMonths, format, isSameDay, parse, subDays } from "date-fns"
import { es } from "date-fns/locale"
import { EXPENSE_LIST } from "@/features/expenses/constants"

const ISO_DAY = "yyyy-MM-dd"
const ISO_MONTH = "yyyy-MM"
const MONTH = /^20\d{2}-(0[1-9]|1[0-2])$/

const isoDay = (date: Date) => format(date, ISO_DAY)
const isoMonth = (date: Date) => format(date, ISO_MONTH)

const parseDay = (day: string) => parse(day, ISO_DAY, new Date())
const parseMonth = (month: string) => parse(month, ISO_MONTH, new Date(2000, 0, 1))

// El mes de la URL, o el actual si falta, no es válido o todavía no llegó
function monthFrom(param: string | null, today = new Date()) {
  const current = isoMonth(today)
  return param && MONTH.test(param) && param <= current ? param : current
}

const shiftMonth = (month: string, by: number) => isoMonth(addMonths(parseMonth(month), by))

const monthLabel = (month: string) => format(parseMonth(month), "MMMM yyyy", { locale: es })

// El año solo se aclara si no es el actual
const monthName = (month: string, today = new Date()) =>
  format(parseMonth(month), month.startsWith(format(today, "yyyy")) ? "MMMM" : "MMMM 'de' yyyy", { locale: es })

const longDay = (day: string) => format(parseDay(day), "d 'de' MMMM 'de' yyyy", { locale: es })

function dayLabel(day: string, today = new Date()) {
  const date = parseDay(day)
  if (isSameDay(date, today)) return EXPENSE_LIST.today
  if (isSameDay(date, subDays(today, 1))) return EXPENSE_LIST.yesterday
  const label = format(date, "EEEE d 'de' MMMM", { locale: es })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export { dayLabel, isoDay, isoMonth, longDay, monthFrom, monthLabel, monthName, shiftMonth }
