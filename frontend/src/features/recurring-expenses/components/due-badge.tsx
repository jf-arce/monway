import { CalendarClock, CircleAlert, CircleHelp } from "lucide-react"
import { Badge } from "@/components/reui/badge"
import { DUE_STATUS } from "@/features/recurring-expenses/constants"
import type { DueStatus } from "@/features/recurring-expenses/utils/due-status"

function DueBadge({ status }: { status: DueStatus }) {
  if (status.kind === "later") return null
  if (status.kind === "soon") {
    return (
      <Badge variant="outline" size="lg" radius="full">
        <CalendarClock aria-hidden />
        {DUE_STATUS.soon(status.days)}
      </Badge>
    )
  }
  const Icon = status.kind === "debited" ? CircleHelp : CircleAlert
  return (
    <Badge variant="warning-light" size="lg" radius="full">
      <Icon aria-hidden />
      {DUE_STATUS[status.kind]}
    </Badge>
  )
}

export { DueBadge }
