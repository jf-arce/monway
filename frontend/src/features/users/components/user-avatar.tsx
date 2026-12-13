import type { ComponentProps } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { initials } from "@/features/users/utils/initials"

function UserAvatar({
  firstName,
  lastName,
  email,
  avatarUrl,
  size,
}: {
  firstName?: string
  lastName?: string
  email?: string
  avatarUrl?: string | null
  size?: ComponentProps<typeof Avatar>["size"]
}) {
  return (
    <Avatar size={size}>
      {/* Google puede rechazar la foto si el pedido lleva referrer */}
      {avatarUrl && <AvatarImage src={avatarUrl} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback>{initials({ firstName, lastName, email })}</AvatarFallback>
    </Avatar>
  )
}

export { UserAvatar }
