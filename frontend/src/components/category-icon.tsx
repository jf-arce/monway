import {
  Bus,
  Ellipsis,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  type LucideIcon,
  PawPrint,
  Repeat,
  ShieldCheck,
  ShoppingCart,
  Ticket,
  Zap,
} from "lucide-react"

// Los nombres son los de `icon` en las categorías del sistema
const ICONS: Record<string, LucideIcon> = {
  house: House,
  zap: Zap,
  landmark: Landmark,
  "shopping-cart": ShoppingCart,
  bus: Bus,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  "paw-print": PawPrint,
  ticket: Ticket,
  "shield-check": ShieldCheck,
  repeat: Repeat,
  ellipsis: Ellipsis,
}

function CategoryIcon({ name, className }: { name: string | undefined; className?: string }) {
  const Icon = (name && ICONS[name]) || Ellipsis
  return <Icon aria-hidden className={className} />
}

export { CategoryIcon }
