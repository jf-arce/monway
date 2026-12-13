const NEXT_PARAM = "next"

// Solo se vuelve a un enlace de invitación: cualquier otro valor podría mandar a otro sitio
const INVITE_NEXT = /^\/invite\/[A-Za-z0-9_-]{1,128}$/

function readNext(params: URLSearchParams) {
  const value = params.get(NEXT_PARAM)
  return value !== null && INVITE_NEXT.test(value) ? value : null
}

// Conserva el destino al pasar de ingresar a registrarse y al volver de Google
function withNext(path: string, next: string | null) {
  return next ? `${path}?${new URLSearchParams({ [NEXT_PARAM]: next })}` : path
}

export { readNext, withNext }
