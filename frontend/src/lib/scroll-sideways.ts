// La rueda del mouse solo mueve en vertical. Se usa como `ref` y no como `onWheel`, que React registra pasivo y no deja frenar la página
function scrollSideways(element: HTMLElement | null) {
  if (!element) return
  const onWheel = (event: WheelEvent) => {
    // El trackpad ya manda el movimiento horizontal, y con ctrl la rueda es zoom
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
    const end = element.scrollWidth - element.clientWidth
    const atEdge = event.deltaY < 0 ? element.scrollLeft <= 0 : element.scrollLeft >= end - 1
    // En la punta, o si todo entra, la página sigue scrolleando como siempre
    if (end <= 0 || atEdge) return
    event.preventDefault()
    element.scrollLeft += event.deltaY
  }
  element.addEventListener("wheel", onWheel, { passive: false })
  return () => element.removeEventListener("wheel", onWheel)
}

export { scrollSideways }
