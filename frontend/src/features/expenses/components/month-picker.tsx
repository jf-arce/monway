import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TRANSACTIONS } from "@/features/expenses/constants"
import { isoMonth, monthLabel, shiftMonth } from "@/features/expenses/utils/months"

function MonthPicker({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label={TRANSACTIONS.previousMonth} onClick={() => onChange(shiftMonth(month, -1))}>
        <ChevronLeft aria-hidden />
      </Button>
      <span aria-live="polite" className="min-w-36 text-center font-medium tabular-nums first-letter:uppercase">
        {monthLabel(month)}
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={TRANSACTIONS.nextMonth}
        disabled={month >= isoMonth(new Date())}
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <ChevronRight aria-hidden />
      </Button>
    </div>
  )
}

export { MonthPicker }
