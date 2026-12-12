import { cn } from "cn"

// Lugar reservado para el control Personal / Hogar
function SpaceSwitcher({ className }: { className?: string }) {
  return <div data-slot="space-switcher" className={cn("h-(--input-button-height)", className)} />
}

export { SpaceSwitcher }
