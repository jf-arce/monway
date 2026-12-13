import { useState } from "react"
import { useNavigate, type To } from "react-router"

// Un panel con ruta propia se cierra primero y navega recién cuando termina la animación:
// si navegara antes, la ruta se desmontaría y el panel desaparecería de golpe
function useRouteOverlay(back: To, options?: { replace: boolean }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(true)

  return {
    close: () => setOpen(false),
    // Se pasa directo al `Overlay`
    props: {
      open,
      onOpenChange: (next: boolean) => {
        if (!next) setOpen(false)
      },
      onOpenChangeComplete: (isOpen: boolean) => {
        if (!isOpen) void navigate(back, options)
      },
    },
  }
}

export { useRouteOverlay }
