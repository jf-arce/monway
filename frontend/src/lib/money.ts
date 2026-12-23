type Currency = "ARS" | "USD"

const SYMBOLS: Record<Currency, string> = { ARS: "$", USD: "US$" }

const CURRENCY_LABELS: Record<Currency, string> = { ARS: "Pesos", USD: "Dólares" }

// Los importes viajan en centavos enteros; acá se convierten de y a lo que escribe la persona
const MAX_CENTS = 10 ** 14

/**
 * Lee un importe escrito a la argentina: punto de miles y coma de decimales ("1.234,56").
 * Un último punto con 1 o 2 dígitos detrás se toma como decimal ("1234.5", "1.234.5"), porque es
 * lo que escribe quien viene de otro teclado. Devuelve centavos, o null si no es un importe.
 */
function parseAmount(text: string): number | null {
  const clean = text.trim().replace(/\s/g, "")
  if (!/^\d[\d.,]*$/.test(clean)) return null

  let integer = clean
  let decimals = ""
  const comma = clean.lastIndexOf(",")
  const dot = clean.lastIndexOf(".")
  const lastDecimalMark = Math.max(comma, dot)
  const afterMark = clean.length - lastDecimalMark - 1
  const markIsDecimal = comma >= 0 || (dot >= 0 && afterMark <= 2)

  if (lastDecimalMark >= 0 && markIsDecimal) {
    integer = clean.slice(0, lastDecimalMark)
    decimals = clean.slice(lastDecimalMark + 1)
  }
  // Los separadores de miles tienen que dividir en grupos de 3
  if (!/^\d{1,3}([.,]\d{3})*$|^\d+$/.test(integer) || !/^\d{0,2}$/.test(decimals)) return null

  const cents = Number(integer.replace(/[.,]/g, "")) * 100 + Number(decimals.padEnd(2, "0"))
  return Number.isSafeInteger(cents) && cents <= MAX_CENTS ? cents : null
}

// Un punto que todavía puede ser decimal: sin coma y con menos de 3 dígitos detrás
const isOpenDot = (text: string) => !text.includes(",") && /\.\d{0,2}$/.test(text)
const countDots = (text: string) => text.split(".").length - 1

/**
 * Pone los puntos de miles mientras se escribe. `inputType` es el del evento del campo.
 * Lo que no tiene forma de importe queda como está, para que lo rechace la validación.
 */
function formatTyping(next: string, previous: string, inputType: string): string {
  if (!/^[\d.,]*$/.test(next)) return next
  // Un punto recién escrito o pegado se respeta hasta saber si es de miles; al borrar, los puntos son los nuestros
  const added = !inputType.startsWith("delete") && (inputType === "insertFromPaste" || countDots(next) > countDots(previous))
  if (isOpenDot(next) && (added || isOpenDot(previous))) return next

  const [integer = "", ...decimals] = next.replaceAll(".", "").split(",")
  if (decimals.length > 1 || (decimals[0]?.length ?? 0) > 2) return next
  const grouped = integer.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+$)/g, ".")
  return decimals.length === 0 ? grouped : `${grouped || "0"},${decimals[0]}`
}

function formatAmount(cents: number, currency: Currency = "ARS"): string {
  const hasCents = cents % 100 !== 0
  const number = new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100)
  return `${SYMBOLS[currency]} ${number}`
}

// Como se muestra dentro del campo, sin el símbolo (que va aparte)
function amountToText(cents: number): string {
  return formatAmount(cents).replace(/^\$\s/, "")
}

export { amountToText, CURRENCY_LABELS, formatAmount, formatTyping, MAX_CENTS, parseAmount, SYMBOLS }
export type { Currency }
