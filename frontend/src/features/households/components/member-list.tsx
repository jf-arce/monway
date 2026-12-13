import { useState, type ReactNode } from "react"
import { Trash2 } from "lucide-react"
import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { motionTransition } from "@/config/motion"
import { cn } from "@/lib/utils"
import type { ChangeableRole, Member } from "@/features/households/api/households"
import { MemberFilters } from "@/features/households/components/member-filters"
import { RoleBadge } from "@/features/households/components/role-badge"
import { RoleSelect } from "@/features/households/components/role-select"
import { CHANGEABLE_ROLES, MEMBER_PANEL, MEMBERS } from "@/features/households/constants"
import { actionError } from "@/features/households/utils/action-error"
import { filterMembers, isFiltering, NO_FILTER } from "@/features/households/utils/filter-members"

type MemberListProps = {
  members: Member[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // El avatar de una persona es de la feature de usuarios: lo pone quien arma la pantalla
  renderAvatar: (member: Member) => ReactNode
  // Sin permiso, la fila queda fija: solo se ve el rol
  canManage: (member: Member) => boolean
  onChangeRole: (member: Member, role: ChangeableRole) => void
  onRemove: (member: Member) => Promise<void>
  // El rol que se está guardando, para no pisarlo con otro cambio
  changingMemberId?: string
  action?: ReactNode
}

type MemberRowProps = Pick<MemberListProps, "onChangeRole" | "onRemove"> & {
  member: Member
  avatar: ReactNode
  manageable: boolean
  // Si hay filas con acciones, las que no tienen dejan el lugar para que el rol quede alineado
  reserveActions: boolean
  changing: boolean
}

const ROLES = CHANGEABLE_ROLES.map((option) => option.value)

// Ancho del selector de rol (w-48) más el botón de quitar, para que el borde derecho de las filas quede alineado
const ACTIONS_WIDTH = "sm:w-[calc(12rem+0.5rem+var(--input-button-height))] sm:justify-end"

function MemberRow({ member, avatar, manageable, reserveActions, changing, onChangeRole, onRemove }: MemberRowProps) {
  const [confirming, setConfirming] = useState(false)
  const displayName = member.name || member.email
  const role = member.role === "owner" ? undefined : member.role

  return (
    <CardRow>
      <Item className="flex-wrap gap-y-2 sm:flex-nowrap">
        <ItemMedia>{avatar}</ItemMedia>
        <ItemContent className="min-w-0 gap-0.5">
          <ItemTitle className="max-w-full">
            <span className="truncate">
              {displayName}
              {member.is_me && <span className="font-normal text-muted-foreground"> · {MEMBERS.you}</span>}
            </span>
          </ItemTitle>
          {member.name && <ItemDescription className="truncate">{member.email}</ItemDescription>}
        </ItemContent>
        <ItemActions className={cn("w-full gap-2 sm:w-auto", reserveActions && ACTIONS_WIDTH)}>
          {manageable ? (
            <>
              <RoleSelect
                label={MEMBERS.roleOf(displayName)}
                value={role}
                roles={ROLES}
                disabled={changing}
                className="flex-1 sm:w-48 sm:flex-none"
                onChange={(next) => {
                  if (next !== member.role) onChangeRole(member, next)
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={MEMBERS.removeOf(displayName)}
                className="text-destructive hover:text-destructive"
                onClick={() => setConfirming(true)}
              >
                <Trash2 aria-hidden />
              </Button>
              <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title={MEMBER_PANEL.remove}
                description={MEMBER_PANEL.confirmRemove(displayName)}
                confirmLabel={MEMBER_PANEL.confirm}
                cancelLabel={MEMBER_PANEL.cancel}
                onConfirm={() => onRemove(member)}
                errorMessage={(caught) => actionError(caught, MEMBER_PANEL.failed)}
              />
            </>
          ) : (
            <RoleBadge role={member.role} />
          )}
        </ItemActions>
      </Item>
    </CardRow>
  )
}

function MemberList({
  members,
  isPending,
  isError,
  onRetry,
  renderAvatar,
  canManage,
  onChangeRole,
  onRemove,
  changingMemberId,
  action,
}: MemberListProps) {
  const [filter, setFilter] = useState(NO_FILTER)
  const filtering = isFiltering(filter)
  const visible = members && filterMembers(members, filter)
  const reserveActions = members?.some(canManage) ?? false

  return (
    <CardSection
      id="members-title"
      title={MEMBERS.title}
      count={members?.length}
      toolbar={
        (members || action) && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            {members && <MemberFilters value={filter} onChange={setFilter} />}
            {action && <div className="sm:ml-auto">{action}</div>}
          </div>
        )
      }
    >
      {isPending && <Skeleton className="h-16 w-full" />}
      {isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{MEMBERS.loadFailed}</p>
          <Button variant="outline" onClick={onRetry}>
            {MEMBERS.retry}
          </Button>
        </div>
      )}
      {visible && filtering && (
        <p role="status" className="sr-only">
          {MEMBERS.results(visible.length)}
        </p>
      )}
      {visible && visible.length === 0 && filtering && (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{MEMBERS.noResults}</EmptyTitle>
          </EmptyHeader>
          <Button variant="outline" onClick={() => setFilter(NO_FILTER)}>
            {MEMBERS.clearFilters}
          </Button>
        </Empty>
      )}
      {visible && (
        <ul className={CARD_ROWS}>
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((member, index) => (
              <m.li
                key={member.id}
                layout
                layoutDependency={index}
                transition={motionTransition.layout}
                exit={{ opacity: 0, scale: 0.98, transition: motionTransition.fade }}
              >
                <MemberRow
                  member={member}
                  avatar={renderAvatar(member)}
                  manageable={canManage(member)}
                  reserveActions={reserveActions}
                  changing={changingMemberId === member.id}
                  onChangeRole={onChangeRole}
                  onRemove={onRemove}
                />
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </CardSection>
  )
}

export { MemberList }
