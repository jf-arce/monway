import { expect, test } from "vitest"
import { scrollSideways } from "@/lib/scroll-sideways"

function row(scrollWidth: number) {
  const element = document.createElement("div")
  Object.defineProperties(element, { scrollWidth: { value: scrollWidth }, clientWidth: { value: 100 } })
  scrollSideways(element)
  return element
}

const wheel = (element: HTMLElement, deltaY: number) => element.dispatchEvent(new WheelEvent("wheel", { deltaY, cancelable: true }))

test("la rueda mueve la fila de costado y frena la página", () => {
  const element = row(300)

  expect(wheel(element, 50)).toBe(false)
  expect(element.scrollLeft).toBe(50)
})

test.each([
  ["en el comienzo, hacia atrás", 300, -50],
  ["si todo entra", 100, 50],
])("%s deja scrollear la página", (_case, width, delta) => {
  expect(wheel(row(width), delta)).toBe(true)
})
