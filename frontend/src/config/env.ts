import { z } from "zod"

const schema = z.object({
  // Vacío: la API está en el mismo origen (en local, por el proxy de Vite)
  VITE_API_URL: z
    .union([z.url({ protocol: /^https?$/ }), z.literal("")])
    .default("")
    .transform((url) => url.replace(/\/+$/, "")),
})

const env = schema.parse(import.meta.env)

export { env }
