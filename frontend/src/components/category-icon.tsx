import {
  Bus,
  Car,
  Ellipsis,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  type LucideIcon,
  PawPrint,
  Repeat,
  Shirt,
  ShoppingCart,
  Ticket,
  Utensils,
  Wrench,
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
  utensils: Utensils,
  car: Car,
  shirt: Shirt,
  wrench: Wrench,
  gift: Gift,
  repeat: Repeat,
  ellipsis: Ellipsis,
}

function CategoryIcon({ name, className }: { name: string | undefined; className?: string }) {
  const Icon = (name && ICONS[name]) || Ellipsis
  return <Icon aria-hidden className={className} />
}

export { CategoryIcon }
