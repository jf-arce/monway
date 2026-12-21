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

// jsdom no la trae y Sonner la llama al tocar un aviso
if (typeof window !== "undefined") Element.prototype.setPointerCapture ??= () => {}
