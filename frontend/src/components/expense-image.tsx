import type { ReactNode } from "react"
import { env } from "@/config/env"

// La imagen que subió la persona, o lo que va en su lugar
function ExpenseImage({ url, fallback }: { url: string | null; fallback: ReactNode }) {
  if (!url) return fallback
  return <img src={`${env.VITE_API_URL}${url}`} alt="" className="size-full rounded-[inherit] object-cover" />
}

export { ExpenseImage }
