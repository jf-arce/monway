import { useQuery } from "@tanstack/react-query"
import { ChevronsUpDown, LogOut, Plus, Settings, User, UserPlus } from "lucide-react"
import type { ReactElement } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenuButton } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { NAV_TEXT } from "@/config/navigation"
import { NEW_HOUSEHOLD, PERSONAL, householdSpace, spacePath, switchSpacePath } from "@/config/paths"
import { sessionQuery } from "@/features/auth/api/auth-api"
import { useLogout } from "@/features/auth/hooks/use-logout"
import { householdsQuery } from "@/features/households/api/households"
import { SpaceAvatar } from "@/features/households/components/space-avatar"
import { canInvite } from "@/features/households/utils/permissions"
import { CREATE_HOUSEHOLD, memberCount, SPACE_TEXT } from "@/features/households/constants"
import { useSpace } from "@/hooks/use-space"
import { meQuery } from "@/features/users/api/me"
import { UserAvatar } from "@/features/users/components/user-avatar"

const PERSONAL_VALUE = "personal"

function SpaceMenu({ variant }: { variant: "sidebar" | "bar" }) {
  const space = useSpace()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { data: households, isPending, isError, refetch } = useQuery(householdsQuery)
  const { data: session } = useQuery(sessionQuery)
  const { data: me } = useQuery(meQuery)
  const logout = useLogout()
  // La sesión ya está en caché, así que el email se ve mientras llega el resto
  const email = me?.email ?? session?.email

  if (isPending) return <Skeleton className="h-(--input-button-height) w-40" />

  const active = space.kind === "household" ? households?.find((household) => household.id === space.id) : undefined
  // Si el hogar no está en la lista (sin acceso), el nombre no se conoce
  const label = space.kind === "personal" ? SPACE_TEXT.personal : active ? active.name : SPACE_TEXT.household
  const fullName = [me?.first_name, me?.last_name].filter(Boolean).join(" ")
  const triggerName = active ? active.name : fullName || label
  const headerName = active ? active.name : fullName || email || label
  const headerHint = active ? memberCount(active.member_count) : email
  const value = space.kind === "household" ? space.id : PERSONAL_VALUE

  const personalAvatar = <UserAvatar firstName={me?.first_name} lastName={me?.last_name} email={email} avatarUrl={me?.avatar_url} />
  const activeAvatar = active ? <SpaceAvatar name={active.name} color={active.color} /> : personalAvatar
  const triggerContent = (
    <>
      {activeAvatar}
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className="flex-1 truncate font-medium">{triggerName}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </span>
    </>
  )
  const trigger: ReactElement =
    variant === "sidebar" ? (
      <SidebarMenuButton size="lg" tooltip={triggerName} />
    ) : (
      <Button variant="ghost" className="max-w-full justify-start gap-2 px-2" />
    )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} aria-label={`${SPACE_TEXT.switch}: ${label}`}>
        {triggerContent}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={variant === "sidebar" ? "top" : "bottom"}
        align="start"
        className="max-h-96 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto"
      >
        <div className="flex items-center gap-3 px-2 py-1.5">
          {activeAvatar}
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{headerName}</span>
            <span className="truncate text-xs text-muted-foreground">{headerHint}</span>
          </span>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {active ? (
            <DropdownMenuItem render={<Link to={spacePath(space, "members")} />} className="min-h-(--input-button-height)">
              <Settings />
              {SPACE_TEXT.householdSettings}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled className="min-h-(--input-button-height)">
              <Settings />
              {NAV_TEXT.settings}
            </DropdownMenuItem>
          )}
          {active &&
            (canInvite(active.role) ? (
              <DropdownMenuItem render={<Link to={`${spacePath(space, "members")}/invite`} />} className="min-h-(--input-button-height)">
                <UserPlus />
                {SPACE_TEXT.inviteMembers}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem disabled className="min-h-(--input-button-height)">
                <UserPlus />
                {SPACE_TEXT.inviteMembers}
              </DropdownMenuItem>
            ))}
          <DropdownMenuItem disabled className="min-h-(--input-button-height)">
            <User />
            {NAV_TEXT.myAccount}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {active && email && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="truncate">{email}</DropdownMenuLabel>
          </DropdownMenuGroup>
        )}
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => {
            const target = next === PERSONAL_VALUE ? PERSONAL : householdSpace(next)
            void navigate(switchSpacePath(pathname, target))
          }}
        >
          <DropdownMenuRadioItem value={PERSONAL_VALUE} className="min-h-(--input-button-height) gap-3">
            {personalAvatar}
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium">{SPACE_TEXT.personal}</span>
              <span className="text-xs text-muted-foreground">{SPACE_TEXT.personalHint}</span>
            </span>
          </DropdownMenuRadioItem>
          {households?.map((household) => (
            <DropdownMenuRadioItem key={household.id} value={household.id} className="min-h-(--input-button-height) gap-3">
              <SpaceAvatar name={household.name} color={household.color} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{household.name}</span>
                <span className="text-xs text-muted-foreground">{memberCount(household.member_count)}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuItem render={<Link to={NEW_HOUSEHOLD} />} className="min-h-(--input-button-height)">
          <Plus />
          {CREATE_HOUSEHOLD.title}
        </DropdownMenuItem>
        {isError && (
          <DropdownMenuItem className="min-h-(--input-button-height)" onClick={() => void refetch()}>
            {`${SPACE_TEXT.loadFailed}. ${SPACE_TEXT.retry}`}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="min-h-(--input-button-height)"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          <LogOut />
          {NAV_TEXT.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { SpaceMenu }
