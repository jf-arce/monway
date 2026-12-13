import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useParams } from "react-router"
import { PERSONAL_HOME, householdSpace, invitePath, paths, spacePath } from "@/config/paths"
import { sessionQuery } from "@/features/auth/api/auth-api"
import { withNext } from "@/features/auth/utils/next-path"
import { acceptInvite, householdsQuery, invitePreviewQuery } from "@/features/households/api/households"
import { InviteCard } from "@/features/households/components/invite-card"
import { formatExpiry } from "@/features/households/utils/format-expiry"
import { ApiError } from "@/lib/api-client"

function InvitePage() {
  const { token = "" } = useParams()
  const queryClient = useQueryClient()
  const preview = useQuery(invitePreviewQuery(token))
  const session = useQuery(sessionQuery)
  const accept = useMutation({
    mutationFn: () => acceptInvite(token),
    onSuccess: (invite) => {
      queryClient.setQueryData(invitePreviewQuery(token).queryKey, invite)
      return queryClient.invalidateQueries({ queryKey: householdsQuery.queryKey })
    },
    // Si ya no sirve (410) o ya era miembro (409), el estado real se vuelve a pedir
    onError: (error) => {
      if (error instanceof ApiError && (error.status === 409 || error.status === 410)) {
        return queryClient.invalidateQueries({ queryKey: invitePreviewQuery(token).queryKey })
      }
    },
  })
  const next = invitePath(token)

  return (
    <InviteCard
      invite={preview.data}
      errorStatus={preview.error instanceof ApiError ? preview.error.status : undefined}
      isPending={preview.isPending || session.isPending}
      isError={preview.isError}
      signedIn={Boolean(session.data)}
      accepting={accept.isPending}
      acceptFailed={accept.isError}
      loginPath={withNext(paths.auth.login, next)}
      registerPath={withNext(paths.auth.register, next)}
      homePath={PERSONAL_HOME}
      householdPath={(id) => spacePath(householdSpace(id), "home")}
      formatExpiry={formatExpiry}
      onAccept={() => accept.mutate()}
      onRetry={() => void preview.refetch()}
    />
  )
}

export { InvitePage }
