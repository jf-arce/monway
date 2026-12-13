import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MEMBERS, ROLE_LABELS, ROLE_ORDER, type Role } from "@/features/households/constants"
import type { MemberFilter } from "@/features/households/utils/filter-members"

type MemberFiltersProps = {
  className?: string
  value: MemberFilter
  onChange: (value: MemberFilter) => void
}

const ROLE_ITEMS = ROLE_ORDER.map((role) => ({ value: role, label: ROLE_LABELS[role] }))

function rolesSummary(roles: Role[]) {
  if (roles.length === 0) return MEMBERS.allRoles
  const [first] = roles
  if (roles.length === 1 && first) return ROLE_LABELS[first]
  return MEMBERS.manyRoles(roles.length)
}

function MemberFilters({ className, value, onChange }: MemberFiltersProps) {
  return (
    <div className={cn("flex flex-col gap-2 sm:flex-row", className)}>
      <InputGroup className="sm:w-64">
        <InputGroupAddon>
          <Search aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label={MEMBERS.searchLabel}
          placeholder={MEMBERS.searchPlaceholder}
          value={value.query}
          onChange={(event) => onChange({ ...value, query: event.target.value })}
        />
      </InputGroup>
      <Select multiple items={ROLE_ITEMS} value={value.roles} onValueChange={(roles) => onChange({ ...value, roles })}>
        <SelectTrigger aria-label={MEMBERS.rolesLabel} className="sm:w-44">
          <SelectValue>{rolesSummary}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {ROLE_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export { MemberFilters }
