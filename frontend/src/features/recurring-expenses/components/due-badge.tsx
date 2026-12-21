import { CalendarClock, CircleAlert, CircleHelp } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { DUE_STATUS } from "@/features/recurring-expenses/constants"
import { dueLevel, type DueStatus } from "@/features/recurring-expenses/utils/due-status"

const VARIANTS = { overdue: "destructive-light", urgent: "warning", near: "warning-light" } as const

function DueBadge({ status }: { status: DueStatus }) {
  const level = dueLevel(status)
  if (level === "none") return null
  const Icon = status.kind === "debited" ? CircleHelp : status.kind === "soon" ? CalendarClock : CircleAlert
  return (
    <Badge variant={VARIANTS[level]} size="lg" radius="full">
      <Icon aria-hidden />
      {status.kind === "soon" ? DUE_STATUS.soon(status.days) : status.kind !== "later" && DUE_STATUS[status.kind]}
    </Badge>
  )
}

export { DueBadge }
