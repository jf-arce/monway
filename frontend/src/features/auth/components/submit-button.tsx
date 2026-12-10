import { Tailspin } from "ldrs/react"
import "ldrs/react/Tailspin.css"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"

const LOADER = { size: 16, stroke: 2, speed: 0.9, color: "currentColor" }

function SubmitButton({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <Button type="submit" size="lg" disabled={loading} aria-busy={loading}>
      {loading && (
        <span aria-hidden className="flex">
          <Tailspin {...LOADER} />
        </span>
      )}
      {children}
    </Button>
  )
}

export { SubmitButton }
