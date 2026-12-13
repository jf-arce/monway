import type { Transition } from "motion/react"

// Para las listas: la fila que sale se funde y las demás ocupan su lugar.
// Llevan `layoutDependency` con su posición: si no, también se animan cuando la card entera se mueve
const fade: Transition = { duration: 0.15, ease: "easeOut" }
const layout: Transition = { type: "spring", stiffness: 500, damping: 40, mass: 0.8 }

// Contenido de las pestañas: sale rápido y el nuevo entra un poco más lento
const tabOut: Transition = { duration: 0.12, ease: "easeIn" }
const tabIn: Transition = { duration: 0.2, ease: "easeOut" }

export const motionTransition = { fade, layout, tabIn, tabOut }
