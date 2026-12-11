import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"
import { DESKTOP_WIDTH, matchMedia, setViewportWidth } from "@/testing/viewport"

// Los tests con entorno node no tienen window
if (typeof window !== "undefined") window.matchMedia = matchMedia

afterEach(() => {
  cleanup()
  setViewportWidth(DESKTOP_WIDTH)
})
