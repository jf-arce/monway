import { ChevronRight, Home, Wallet } from "lucide-react"
import { Link } from "react-router"
import { PageHeader } from "@/components/page-header"
import { CardRow } from "@/components/card-section"
import { IconTile } from "@/components/reui/icon-tile"
import { Card, CardContent } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { PERSONAL, spacePath } from "@/config/paths"
import { PAYMENT_METHODS } from "@/features/payment-methods/constants"
import { HOUSEHOLD_SCREEN, memberCountLabel } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useSpace } from "@/hooks/use-space"

function HouseholdItem({ householdId }: { householdId: string }) {
  const space = useSpace()
  const { household } = useActiveHousehold(householdId)

  return (
    <Item render={<Link to={spacePath(space, "members")} />}>
      <ItemMedia>
        <IconTile>
          <Home aria-hidden />
        </IconTile>
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle>{HOUSEHOLD_SCREEN.title}</ItemTitle>
        {household && (
          <ItemDescription className="truncate">{`${household.name} · ${memberCountLabel(household.member_count)}`}</ItemDescription>
        )}
      </ItemContent>
      <ItemActions>
        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
      </ItemActions>
    </Item>
  )
}

function PaymentMethodsItem() {
  return (
    <Item render={<Link to={spacePath(PERSONAL, "payment-methods")} />}>
      <ItemMedia>
        <IconTile>
          <Wallet aria-hidden />
        </IconTile>
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle>{PAYMENT_METHODS.title}</ItemTitle>
      </ItemContent>
      <ItemActions>
        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
      </ItemActions>
    </Item>
  )
}

function MorePage() {
  const space = useSpace()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Más" />
      <Card className="py-2 sm:py-2">
        <CardContent>
          <CardRow>
            {space.kind === "household" ? <HouseholdItem householdId={space.id} /> : <PaymentMethodsItem />}
          </CardRow>
        </CardContent>
      </Card>
    </div>
  )
}

export { MorePage }
