import type { Currency } from "@/lib/money"

const STAR_POINTS = [
  [2.2, 2.2], [4.6, 2.2], [7, 2.2], [3.4, 4], [5.8, 4], [2.2, 5.8], [4.6, 5.8], [7, 5.8],
] as const

function Argentina() {
  return (
    <>
      <rect width="20" height="14" fill="#74acdf" />
      <rect y="4.67" width="20" height="4.67" fill="#fff" />
      <circle cx="10" cy="7" r="1.4" fill="#f6b40e" />
    </>
  )
}

function UnitedStates() {
  return (
    <>
      <rect width="20" height="14" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((row) => (
        <rect key={row} y={row * 1.077} width="20" height="1.077" fill="#b22234" />
      ))}
      <rect width="9" height="7.5" fill="#3c3b6e" />
      {STAR_POINTS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.5" fill="#fff" />
      ))}
    </>
  )
}

// Decorativa: la moneda ya se lee en el texto de al lado
function CurrencyFlag({ currency }: { currency: Currency }) {
  return (
    <svg viewBox="0 0 20 14" className="h-3.5 w-5 shrink-0 rounded-[2px] ring-1 ring-foreground/20" aria-hidden>
      {currency === "ARS" ? <Argentina /> : <UnitedStates />}
    </svg>
  )
}

export { CurrencyFlag }
