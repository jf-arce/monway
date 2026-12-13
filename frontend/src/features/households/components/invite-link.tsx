import { useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { INVITE_LINK } from "@/features/households/constants"

const LOCALE = "es-AR"
const TIME_ZONE = "America/Argentina/Buenos_Aires"
const QR_MARGIN_MODULES = 4

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})
const timeFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

type InviteLinkProps = {
  url: string
  expiresAt: string
}

export function InviteLink({ url, expiresAt }: InviteLinkProps) {
  const [copiedUrl, setCopiedUrl] = useState<string>()
  const expiration = new Date(expiresAt)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedUrl(url)
      toast.success(INVITE_LINK.copySuccess)
    } catch {
      setCopiedUrl(undefined)
      toast.error(INVITE_LINK.copyError)
    }
  }

  return (
    <div className="grid min-w-0 gap-4">
      <div className="min-w-0 space-y-2">
        <p className="text-sm font-medium">{INVITE_LINK.label}</p>
        <p className="select-text wrap-anywhere rounded-lg border border-input p-2.5 text-sm">
          {url}
        </p>
        <Button type="button" onClick={copyLink}>
          {copiedUrl === url ? INVITE_LINK.copied : INVITE_LINK.copy}
        </Button>
      </div>
      <QRCodeSVG
        value={url}
        role="img"
        aria-label={INVITE_LINK.qrLabel}
        bgColor="#fff"
        fgColor="#000"
        level="M"
        boostLevel={false}
        marginSize={QR_MARGIN_MODULES}
        className="h-auto max-w-full"
      />
      <p className="text-sm text-muted-foreground tabular-nums">
        {INVITE_LINK.expiration(dateFormatter.format(expiration), timeFormatter.format(expiration))}
      </p>
    </div>
  )
}
