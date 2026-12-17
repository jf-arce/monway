import type { Transition } from "motion/react"

// Para las listas: la fila que sale se funde y las demás ocupan su lugar.
// Llevan `layoutDependency` con su posición: si no, también se animan cuando la card entera se mueve
const fade: Transition = { duration: 0.15, ease: "easeOut" }
const layout: Transition = { type: "spring", stiffness: 500, damping: 40, mass: 0.8 }

// Contenido de las pestañas: sale rápido y el nuevo entra un poco más lento
const tabOut: Transition = { duration: 0.12, ease: "easeIn" }
const tabIn: Transition = { duration: 0.2, ease: "easeOut" }

// Pantalla de éxito: el círculo se dibuja, después el check y al final el texto
// La opacidad salta sin fundido cuando le toca: si se fundiera, el check se vería a medias antes de empezar a dibujarse
const drawCircle: Transition = { strokeDashoffset: { duration: 0.5, ease: "easeOut" }, opacity: { duration: 0 } }
const drawCheck: Transition = { strokeDashoffset: { duration: 0.35, ease: "easeOut", delay: 0.5 }, opacity: { duration: 0, delay: 0.5 } }
const rise: Transition = { duration: 0.3, ease: "easeOut", delay: 0.85 }
// Lo que dura la pantalla de éxito antes de seguir, y su versión sin movimiento
const SUCCESS_MS = 1500
const SUCCESS_STILL_MS = 800

export const motionTransition = { fade, layout, tabIn, tabOut, drawCircle, drawCheck, rise }
export { SUCCESS_MS, SUCCESS_STILL_MS }
