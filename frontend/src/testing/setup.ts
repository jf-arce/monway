import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { MotionGlobalConfig } from "motion/react"
import { afterEach } from "vitest"
import { DESKTOP_WIDTH, matchMedia, setViewportWidth } from "@/testing/viewport"

// Las animaciones no deben demorar los tests ni obligar a esperas fijas
MotionGlobalConfig.skipAnimations = true

// Los tests con entorno node no tienen window
if (typeof window !== "undefined") window.matchMedia = matchMedia

afterEach(() => {
  cleanup()
  setViewportWidth(DESKTOP_WIDTH)
})

// jsdom no las trae: Sonner usa la primera al tocar un aviso y las listas, la segunda al señalar una fila
if (typeof window !== "undefined") {
  Element.prototype.setPointerCapture ??= () => {}
  Element.prototype.scrollIntoView ??= () => {}
}
