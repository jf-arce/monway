import { Plus } from "lucide-react"
import { Link, type To } from "react-router"
import { cn } from "cn"

// La card punteada para sumar algo a una lista
function AddCard({ to, label, className }: { to: To; label: string; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        "flex min-h-39 items-center justify-center gap-2 rounded-xl border border-dashed p-4 text-sm font-medium outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring",
        className,
      )}
    >
      <Plus aria-hidden className="size-4" />
      {label}
    </Link>
  )
}

export { AddCard }
