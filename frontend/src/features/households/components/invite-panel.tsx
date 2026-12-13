import { useState } from "react"
import { Link2, QrCode, ShieldCheck, Ticket, Timer, User, type LucideIcon } from "lucide-react"
import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"
import { OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { FieldError, FieldLabel } from "@/components/ui/field"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { motionTransition } from "@/config/motion"
import type { ChangeableRole, CreatedInvite } from "@/features/households/api/households"
import { InviteLink, InviteQr } from "@/features/households/components/invite-link"
import { RoleSelect } from "@/features/households/components/role-select"
import { CHANGEABLE_ROLES, INVITE } from "@/features/households/constants"
import { actionError } from "@/features/households/utils/action-error"

type Tab = "link" | "qr"

type InvitePanelProps = {
  roles: ChangeableRole[]
  buildUrl: (token: string) => string
  formatExpiry: (isoDate: string) => string
  onCreate: (role: ChangeableRole) => Promise<CreatedInvite>
  onClose: () => void
}

const RULE_ICONS: LucideIcon[] = [Timer, Ticket, ShieldCheck]
// Siempre entra de izquierda a derecha, sin importar la pestaña de origen
const SLIDE = 12

function InvitePanel({ roles, buildUrl, formatExpiry, onCreate, onClose }: InvitePanelProps) {
  const [tab, setTab] = useState<Tab>("link")
  const [role, setRole] = useState<ChangeableRole | undefined>(roles.at(-1))
  const [created, setCreated] = useState<CreatedInvite>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function generate() {
    if (!role) return
    setBusy(true)
    setError(undefined)
    try {
      setCreated(await onCreate(role))
    } catch (caught) {
      setError(actionError(caught, INVITE.failed))
    } finally {
      setBusy(false)
    }
  }

  const roleDescription = CHANGEABLE_ROLES.find((option) => option.value === role)?.description
  const url = created ? buildUrl(created.token) : undefined
  const rules = INVITE.rules.map((rule, index) => (created && index === 0 ? INVITE.expires(formatExpiry(created.expires_at)) : rule))

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={tab} onValueChange={(next) => setTab(next === "qr" ? "qr" : "link")}>
        <TabsList aria-label={INVITE.tabs} className="w-full">
          <TabsTrigger value="link">
            <Link2 aria-hidden />
            {INVITE.linkTab}
          </TabsTrigger>
          <TabsTrigger value="qr">
            <QrCode aria-hidden />
            {INVITE.qrTab}
          </TabsTrigger>
        </TabsList>
        <TabsContent value={tab} className="pt-3 text-base">
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={tab}
              initial={{ opacity: 0, x: -SLIDE }}
              animate={{ opacity: 1, x: 0, transition: motionTransition.tabIn }}
              exit={{ opacity: 0, transition: motionTransition.tabOut }}
            >
              {url ? (
                tab === "link" ? (
                  <InviteLink url={url} />
                ) : (
                  <InviteQr url={url} />
                )
              ) : (
                <p className="text-muted-foreground">{tab === "link" ? INVITE.linkIntro : INVITE.qrIntro}</p>
              )}
            </m.div>
          </AnimatePresence>
        </TabsContent>
      </Tabs>
      {!created && (
        <div className="flex flex-col gap-2">
          <FieldLabel>{INVITE.role}</FieldLabel>
          <RoleSelect
            label={INVITE.role}
            value={role}
            roles={roles}
            media={<User aria-hidden className="text-muted-foreground" />}
            onChange={setRole}
          />
          {roleDescription && <p className="text-sm text-muted-foreground">{roleDescription}</p>}
        </div>
      )}
      <ul className="flex flex-col gap-2.5 rounded-xl border p-4 text-sm text-muted-foreground tabular-nums">
        {rules.map((rule, index) => {
          const Icon = RULE_ICONS[index]
          return (
            <li key={INVITE.rules[index]} className="flex items-center gap-2.5">
              {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
              {rule}
            </li>
          )
        })}
      </ul>
      <FieldError errors={error ? [{ message: error }] : []} />
      <OverlayFooter>
        {created ? (
          <>
            <Button size="lg" onClick={onClose}>
              {INVITE.done}
            </Button>
            <Button size="lg" variant="outline" onClick={() => setCreated(undefined)}>
              {INVITE.another}
            </Button>
          </>
        ) : (
          <>
            <Button size="lg" disabled={!role || busy} onClick={() => void generate()}>
              {tab === "link" ? <Link2 aria-hidden /> : <QrCode aria-hidden />}
              {tab === "link" ? INVITE.generate : INVITE.generateQr}
            </Button>
            <Button size="lg" variant="outline" onClick={onClose}>
              {INVITE.cancel}
            </Button>
          </>
        )}
      </OverlayFooter>
    </div>
  )
}

export { InvitePanel }
