import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { Household } from "@/features/households/api/households"
import { HOUSEHOLD_ICONS } from "@/features/households/constants"
import { readableForeground } from "@/features/households/utils/readable-foreground"

// El ícono se dibuja sobre un color libre: la señal es el nombre, que siempre se ve al lado
function HouseholdAvatar({ icon, color }: Pick<Household, "icon" | "color">) {
  const Icon = HOUSEHOLD_ICONS[icon]

  return (
    <Avatar>
      <AvatarFallback style={{ backgroundColor: color, color: readableForeground(color) }}>
        <Icon className="size-4" aria-hidden />
      </AvatarFallback>
    </Avatar>
  )
}

export { HouseholdAvatar }
