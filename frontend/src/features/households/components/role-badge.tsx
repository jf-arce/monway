import { Crown, Eye, ShieldCheck, User, type LucideIcon } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { ROLE_LABELS, type Role } from "@/features/households/constants"

const ROLE_ICONS: Record<Role, LucideIcon> = {
  owner: Crown,
  admin: ShieldCheck,
  member: User,
  viewer: Eye,
}

const ROLE_VARIANTS = {
  owner: "primary-light",
  admin: "secondary",
  member: "outline",
  viewer: "outline",
} as const satisfies Record<Role, "primary-light" | "secondary" | "outline">

// Con ícono y texto: el rol nunca depende solo del color
function RoleBadge({ role }: { role: Role }) {
  const Icon = ROLE_ICONS[role]
  return (
    <Badge variant={ROLE_VARIANTS[role]} size="lg">
      <Icon aria-hidden />
      {ROLE_LABELS[role]}
    </Badge>
  )
}

export { RoleBadge }
