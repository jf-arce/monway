import { DEFAULT_HOUSEHOLD_COLOR } from "@/features/households/constants"

const BLACK = "#000000"
const WHITE = "#FFFFFF"
const HEX_COLOR = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i

function channel(hex: string) {
  const value = parseInt(hex, 16) / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function luminance(color: string) {
  const [, red = "", green = "", blue = ""] = HEX_COLOR.exec(color) ?? HEX_COLOR.exec(DEFAULT_HOUSEHOLD_COLOR) ?? []
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
}

// Blanco o negro, el que más contraste dé con el fondo: uno de los dos siempre llega a 4,5:1
function readableForeground(background: string) {
  const light = luminance(background)
  const contrastWithWhite = 1.05 / (light + 0.05)
  const contrastWithBlack = (light + 0.05) / 0.05
  return contrastWithBlack >= contrastWithWhite ? BLACK : WHITE
}

export { readableForeground }
