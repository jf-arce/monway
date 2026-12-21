import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { EXPENSE_LIST } from "@/features/expenses/constants"

function ListLoading() {
  return <Skeleton className="h-48 rounded-xl" aria-busy />
}

function ListError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert">{EXPENSE_LIST.loadFailed}</p>
      <Button variant="outline" onClick={onRetry}>
        {EXPENSE_LIST.retry}
      </Button>
    </div>
  )
}

function ListEmpty({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {children}
    </Empty>
  )
}

export { ListEmpty, ListError, ListLoading }
