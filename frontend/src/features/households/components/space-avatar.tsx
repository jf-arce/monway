import type { ComponentProps } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { readableForeground } from "@/features/households/utils/readable-foreground"

type SpaceAvatarProps = {
  name: string
  color?: string
  size?: ComponentProps<typeof Avatar>["size"]
}

// La inicial sale del nombre, que siempre se ve al lado: ni el color ni la letra son la única señal.
// Sin color (Personal) usa el neutro del tema
function SpaceAvatar({ name, color, size }: SpaceAvatarProps) {
  return (
    <Avatar size={size}>
      <AvatarFallback style={color ? { backgroundColor: color, color: readableForeground(color) } : undefined}>
        <span aria-hidden>{name.trim().charAt(0).toUpperCase()}</span>
      </AvatarFallback>
    </Avatar>
  )
}

export { SpaceAvatar }
