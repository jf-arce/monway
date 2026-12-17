import { useReducedMotion } from "motion/react"
import * as m from "motion/react-m"
import { useCallback, useEffect, useRef } from "react"
import { motionTransition, SUCCESS_MS, SUCCESS_STILL_MS } from "@/config/motion"

// Largos reales de los trazos: con `pathLength` normalizado a 1, Chrome dibuja a destellos los guiones de fracciones de píxel cerca del final
const CIRCLE_LENGTH = 264
const CHECK_LENGTH = 55

type SuccessScreenProps = {
  title: string
  // Lo que anuncia el lector de pantalla además del título
  announcement: string
  // Se llama al terminar la animación, o antes si la persona toca la pantalla o aprieta Escape
  onDone: () => void
}

// Confirmación a pantalla completa: un check que se dibuja y sigue solo, sin bloquear a nadie
function SuccessScreen({ title, announcement, onDone }: SuccessScreenProps) {
  const still = useReducedMotion()
  const finished = useRef(false)
  const latest = useRef(onDone)

  useEffect(() => {
    latest.current = onDone
  })

  const done = useCallback(() => {
    if (finished.current) return
    finished.current = true
    latest.current()
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(done, still ? SUCCESS_STILL_MS : SUCCESS_MS)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") done()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("keydown", onKey)
    }
  }, [done, still])

  return (
    <m.div
      role="status"
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center gap-6 bg-background"
      initial={still ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={motionTransition.fade}
      onClick={done}
    >
      <svg viewBox="0 0 96 96" aria-hidden className="size-24 text-primary" fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        <m.circle
          cx={48}
          cy={48}
          r={42}
          strokeDasharray={CIRCLE_LENGTH}
          initial={still ? false : { strokeDashoffset: CIRCLE_LENGTH, opacity: 0 }}
          animate={{ strokeDashoffset: 0, opacity: 1 }}
          transition={motionTransition.drawCircle}
        />
        <m.path
          d="M30 50 L43 63 L67 36"
          strokeDasharray={CHECK_LENGTH}
          initial={still ? false : { strokeDashoffset: CHECK_LENGTH, opacity: 0 }}
          animate={{ strokeDashoffset: 0, opacity: 1 }}
          transition={motionTransition.drawCheck}
        />
      </svg>
      <m.p
        className="text-2xl font-semibold"
        initial={still ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={motionTransition.rise}
      >
        {title}
      </m.p>
      <span className="sr-only">{announcement}</span>
    </m.div>
  )
}

export { SuccessScreen }
