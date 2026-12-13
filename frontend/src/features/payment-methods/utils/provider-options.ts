import {
  CARD_BRANDS,
  GROUP_LABELS,
  WALLET_PROVIDERS,
  type CardBrand,
  type ProviderGroup,
  type ProviderOption,
  type WalletProvider,
} from "@/features/payment-methods/providers"

type Provider = ProviderOption<WalletProvider> | ProviderOption<CardBrand>

const ALL_PROVIDERS: readonly Provider[] = [...WALLET_PROVIDERS, ...CARD_BRANDS]

const providerOf = (value: string) => ALL_PROVIDERS.find((provider) => provider.value === value)

// Opciones de un tipo de medio. Los que no eligen de una lista (cuenta, efectivo) no tienen
function optionsFor(kind: string): readonly Provider[] {
  if (kind === "wallet") return WALLET_PROVIDERS
  if (kind === "credit_card") return CARD_BRANDS
  return []
}

type ProviderSection = { group: ProviderGroup; label: string; items: Provider[] }

// Agrupa conservando el orden de la lista
function sectionsOf(options: readonly Provider[]): ProviderSection[] {
  const sections: ProviderSection[] = []
  for (const option of options) {
    const section = sections.find((candidate) => candidate.group === option.group)
    if (section) section.items.push(option)
    else sections.push({ group: option.group, label: GROUP_LABELS[option.group], items: [option] })
  }
  return sections
}

export { optionsFor, providerOf, sectionsOf }
export type { Provider, ProviderSection }
