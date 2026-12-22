import { CircleAlert } from "lucide-react"
import { Link, type To } from "react-router"
import { buttonVariants } from "@/components/ui/button"

type DueNotice = { id: string; text: string; actionLabel: string; actionAria: string; to: To }

// Avisos de lo que vence hoy o ya venció, con el atajo para marcarlo pagado
function DueNotices({ notices }: { notices: readonly DueNotice[] }) {
  if (notices.length === 0) return null

  return (
    <ul className="flex flex-col gap-2">
      {notices.map((notice) => (
        <li
          key={notice.id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-warning/60 bg-warning/10 px-4 py-3 text-sm"
        >
          <span className="flex items-center gap-2">
            <CircleAlert aria-hidden className="size-4 shrink-0 text-warning" />
            {notice.text}
          </span>
          <Link to={notice.to} aria-label={notice.actionAria} className={buttonVariants({ variant: "outline" })}>
            {notice.actionLabel}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export { DueNotices }
export type { DueNotice }
