import { cn } from "cn"

function Logo({ className }: { className?: string }) {
  return <img src="/images/monway-logo-oscuro.svg" alt="Monway" className={cn("h-auto w-35", className)} />
}

export { Logo }
