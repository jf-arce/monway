import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { readableForeground } from "@/features/households/utils/readable-foreground"

// La inicial sale del nombre, que siempre se ve al lado: ni el color ni la letra son la única señal.
// Sin color (Personal) usa el neutro del tema
function SpaceAvatar({ name, color }: { name: string; color?: string }) {
  return (
    <Avatar>
      <AvatarFallback style={color ? { backgroundColor: color, color: readableForeground(color) } : undefined}>
        <span aria-hidden>{name.trim().charAt(0).toUpperCase()}</span>
      </AvatarFallback>
    </Avatar>
  )
}

export { SpaceAvatar }
