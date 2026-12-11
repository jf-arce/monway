import { useQuery } from "@tanstack/react-query"
import { LogOut } from "lucide-react"
import type { ReactElement } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { NAV_TEXT } from "@/config/navigation"
import { sessionQuery } from "@/features/auth/api/auth-api"
import { useLogout } from "@/features/auth/hooks/use-logout"

function AccountMenu({
  trigger,
  side,
  showEmail = false,
}: {
  trigger: ReactElement
  side: "top" | "bottom"
  showEmail?: boolean
}) {
  const { data: user } = useQuery(sessionQuery)
  const logout = useLogout()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} aria-label={NAV_TEXT.account}>
        <Avatar>
          <AvatarFallback>{user?.email.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        {showEmail && <span className="truncate">{user?.email}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align="end" className="w-auto min-w-48">
        <DropdownMenuItem disabled={logout.isPending} onClick={() => logout.mutate()}>
          <LogOut />
          {NAV_TEXT.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { AccountMenu }
