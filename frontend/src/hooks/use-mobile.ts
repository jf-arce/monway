import * as React from "react"

// Desde 1024 px es escritorio (el lg de Tailwind). La tablet usa el layout de celular
const MOBILE_QUERY = "(max-width: 1023px)"
// Por debajo de 768 px las acciones de una fila no entran en botones
const COMPACT_QUERY = "(max-width: 767px)"

// Con useSyncExternalStore el primer render ya tiene el valor correcto
function useMediaQuery(media: string) {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const query = window.matchMedia(media)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    [media],
  )
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(media).matches)
}

export const useIsMobile = () => useMediaQuery(MOBILE_QUERY)

export const useIsCompact = () => useMediaQuery(COMPACT_QUERY)
