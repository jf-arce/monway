import { ListCard } from "@/components/list-group"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Con la forma del resumen, para que nada salte al llegar los datos
function SummarySkeleton() {
  return (
    <Card aria-busy>
      <CardContent className="@container">
        <div className="grid gap-4 @2xl:grid-cols-2 @2xl:gap-8">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-10 w-52" />
            <Skeleton className="h-5 w-64 max-w-full" />
          </div>
          <div className="flex flex-col gap-2 border-t pt-4 @2xl:border-t-0 @2xl:border-l @2xl:pt-0 @2xl:pl-8">
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-7 w-full" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function RowsSkeleton() {
  return (
    <div aria-busy>
      <ListCard>
        <div className="divide-y">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex min-h-16 items-center gap-2.5 px-4 py-3">
              <Skeleton className="size-10 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-40 max-w-full" />
                <Skeleton className="h-4 w-56 max-w-full" />
              </div>
              <Skeleton className="h-5 w-20 shrink-0" />
            </div>
          ))}
        </div>
      </ListCard>
    </div>
  )
}

export { RowsSkeleton, SummarySkeleton }
