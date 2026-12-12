import { useQuery } from "@tanstack/react-query"
import { ChevronsUpDown } from "lucide-react"
import { useLocation, useNavigate } from "react-router"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { PERSONAL, householdSpace, switchSpacePath } from "@/config/paths"
import { householdsQuery } from "@/features/households/api/households"
import { HouseholdAvatar } from "@/features/households/components/household-avatar"
import { memberCount, SPACE_TEXT } from "@/features/households/constants"
import { meQuery } from "@/features/users/api/me"
import { UserAvatar } from "@/features/users/components/user-avatar"
import { useSpace } from "@/hooks/use-space"
import { cn } from "cn"

const PERSONAL_VALUE = "personal"

function PersonalAvatar() {
  const { data: me } = useQuery(meQuery)
  return <UserAvatar firstName={me?.first_name} lastName={me?.last_name} email={me?.email} avatarUrl={me?.avatar_url} />
}

function SpaceSwitcher({ className }: { className?: string }) {
  const space = useSpace()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { data: households, isPending, isError, refetch } = useQuery(householdsQuery)

  if (isPending) return <Skeleton className={cn("h-(--input-button-height) w-40", className)} />

  const active = space.kind === "household" ? households?.find((household) => household.id === space.id) : undefined
  // Si el hogar no está en la lista (sin acceso), el nombre no se conoce
  const label = space.kind === "personal" ? SPACE_TEXT.personal : active ? `${SPACE_TEXT.household} · ${active.name}` : SPACE_TEXT.household

  // Sin hogares no hay nada que elegir
  if (!isError && households.length === 0 && space.kind === "personal") {
    return (
      <div className={cn("flex h-(--input-button-height) items-center gap-2 px-2", className)}>
        <PersonalAvatar />
        <span className="truncate font-medium">{SPACE_TEXT.personal}</span>
      </div>
    )
  }

  const value = space.kind === "household" ? space.id : PERSONAL_VALUE

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" className={cn("max-w-full justify-start gap-2 px-2", className)} />}
        aria-label={`${SPACE_TEXT.switch}: ${label}`}
      >
        {active ? <HouseholdAvatar icon={active.icon} color={active.color} /> : <PersonalAvatar />}
        <span className="truncate font-medium">{label}</span>
        <ChevronsUpDown className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => {
            const target = next === PERSONAL_VALUE ? PERSONAL : householdSpace(next)
            void navigate(switchSpacePath(pathname, target))
          }}
        >
          <DropdownMenuRadioItem value={PERSONAL_VALUE} className="min-h-(--input-button-height) gap-3">
            <PersonalAvatar />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium">{SPACE_TEXT.personal}</span>
              <span className="text-xs text-muted-foreground">{SPACE_TEXT.personalHint}</span>
            </span>
          </DropdownMenuRadioItem>
          {households?.map((household) => (
            <DropdownMenuRadioItem key={household.id} value={household.id} className="min-h-(--input-button-height) gap-3">
              <HouseholdAvatar icon={household.icon} color={household.color} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{household.name}</span>
                <span className="text-xs text-muted-foreground">{memberCount(household.member_count)}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {isError && (
          <DropdownMenuItem className="min-h-(--input-button-height)" onClick={() => void refetch()}>
            {`${SPACE_TEXT.loadFailed}. ${SPACE_TEXT.retry}`}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { SpaceSwitcher }
