import { vi } from "vitest"

// Las claves son "MÉTODO ruta". Un pedido sin respuesta definida falla
function mockFetch(responses: Record<string, () => Response>) {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url}`
    const respond = responses[key]
    if (!respond) throw new Error(`Pedido sin mock: ${key}`)
    return respond()
  })
}

export { mockFetch }
