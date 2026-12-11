import { useQuery } from "@tanstack/react-query"
import { LogOut } from "lucide-react"
import type { ReactElement } from "react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { NAV_TEXT } from "@/config/navigation"
import { sessionQuery } from "@/features/auth/api/auth-api"
import { useLogout } from "@/features/auth/hooks/use-logout"
import { meQuery } from "@/features/users/api/me"
import { UserAvatar } from "@/features/users/components/user-avatar"

function AccountMenu({
  trigger,
  side,
  showEmail = false,
}: {
  trigger: ReactElement
  side: "top" | "bottom"
  showEmail?: boolean
}) {
  const { data: session } = useQuery(sessionQuery)
  const { data: me } = useQuery(meQuery)
  // La sesión ya está en caché, así que el email se ve mientras llega el resto
  const email = me?.email ?? session?.email
  const logout = useLogout()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} aria-label={NAV_TEXT.account}>
        <UserAvatar firstName={me?.first_name} lastName={me?.last_name} email={email} avatarUrl={me?.avatar_url} />
        {showEmail && <span className="truncate">{email}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align="end" className="w-auto min-w-48">
        <DropdownMenuItem variant="destructive" disabled={logout.isPending} onClick={() => logout.mutate()}>
          <LogOut />
          {NAV_TEXT.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { AccountMenu }
