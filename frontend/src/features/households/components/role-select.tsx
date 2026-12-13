import type { ReactNode } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { ChangeableRole } from "@/features/households/api/households"
import { CHANGEABLE_ROLES, ROLE_LABELS } from "@/features/households/constants"

type RoleSelectProps = {
  label: string
  value: ChangeableRole | undefined
  onChange: (role: ChangeableRole) => void
  // Los roles que se pueden elegir, en el orden de `CHANGEABLE_ROLES`
  roles: readonly ChangeableRole[]
  disabled?: boolean
  // Va antes del texto, por ejemplo un ícono
  media?: ReactNode
  className?: string
}

function RoleSelect({ label, value, onChange, roles, disabled, media, className }: RoleSelectProps) {
  const options = CHANGEABLE_ROLES.filter((option) => roles.includes(option.value))
  const items = options.map((option) => ({
    value: option.value,
    label: ROLE_LABELS[option.value],
  }))

  return (
    <Select
      items={items}
      value={value ?? null}
      disabled={disabled}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate.value === next)
        if (option) onChange(option.value)
      }}
    >
      <SelectTrigger aria-label={label} className={className}>
        {media}
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="min-w-56">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} description={option.description}>
            {ROLE_LABELS[option.value]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { RoleSelect }
