const DESKTOP_WIDTH = 1280
const MOBILE_WIDTH = 390

let width = DESKTOP_WIDTH

function setViewportWidth(value: number) {
  width = value
}

// jsdom no trae matchMedia. Solo entiende max-width; el resto no coincide
function matchMedia(query: string) {
  const maxWidth = query.match(/max-width:\s*(\d+)px/)?.[1]
  return {
    media: query,
    matches: maxWidth !== undefined && width <= Number(maxWidth),
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }
}

export { DESKTOP_WIDTH, matchMedia, MOBILE_WIDTH, setViewportWidth }
