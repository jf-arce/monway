import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { INVITE_LINK } from "@/features/households/constants"

const QR_MARGIN_MODULES = 4

function InviteLink({ url }: { url: string }) {
  const [copiedUrl, setCopiedUrl] = useState<string>()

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

  const copied = copiedUrl === url

  return (
    <div className="min-w-0 space-y-2">
      <p className="text-sm font-medium">{INVITE_LINK.label}</p>
      <div className="flex flex-col gap-2">
        <p className="min-w-0 select-text wrap-anywhere rounded-lg border border-input p-2.5 text-sm">
          {url}
        </p>
        <Button type="button" variant="outline" size="lg" className="w-full" onClick={copyLink}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? INVITE_LINK.copied : INVITE_LINK.copy}
        </Button>
      </div>
    </div>
  )
}

function InviteQr({ url }: { url: string }) {
  return (
    <div className="mx-auto w-full max-w-56 overflow-hidden rounded-xl bg-white">
      <QRCodeSVG
        value={url}
        role="img"
        aria-label={INVITE_LINK.qrLabel}
        bgColor="#fff"
        fgColor="#000"
        level="M"
        boostLevel={false}
        marginSize={QR_MARGIN_MODULES}
        className="block h-auto w-full"
      />
    </div>
  )
}

export { InviteLink, InviteQr }
