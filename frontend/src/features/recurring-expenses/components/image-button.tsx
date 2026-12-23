import { Pencil } from "lucide-react"
import type { ReactNode } from "react"
import { EXPENSE_IMAGE } from "@/features/recurring-expenses/constants"

type ImageButtonProps = { name: string; onClick: () => void; children: ReactNode }

// El borde es el del propio botón, como en los campos: ahí se ve el foco
function ImageButton({ name, onClick, children }: ImageButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={EXPENSE_IMAGE.buttonAria(name)}
      className="relative flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-input outline-none transition-colors hover:border-primary/40 focus-visible:border-ring dark:bg-input/30 [&>img]:absolute [&>img]:inset-0 [&>svg]:size-5"
    >
      {children}
      <span aria-hidden className="absolute -right-1.5 -bottom-1.5 flex size-4.5 items-center justify-center rounded-full bg-foreground text-background">
        <Pencil className="size-2.5" />
      </span>
    </button>
  )
}

export { ImageButton }
