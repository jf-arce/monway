import * as React from "react"

// Desde 1024 px es escritorio (el lg de Tailwind). La tablet usa el layout de celular
const MOBILE_BREAKPOINT = 1024
const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

function subscribe(onChange: () => void) {
  const query = window.matchMedia(MOBILE_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

const getSnapshot = () => window.matchMedia(MOBILE_QUERY).matches

// Con useSyncExternalStore el primer render ya tiene el valor correcto
export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, getSnapshot)
}
