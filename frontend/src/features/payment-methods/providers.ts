import type { components } from "@/api/schema"

type WalletProvider = components["schemas"]["WalletProvider"]
type CardBrand = components["schemas"]["CardBrand"]

type ProviderGroup = "wallets" | "crypto" | "international" | "cards"

type ProviderOption<Value extends string> = {
  value: Value
  label: string
  group: ProviderGroup
  // Otros nombres con los que la gente la busca
  aliases?: readonly string[]
  // Archivo en `public/provider-logos`. Sin logo se muestra un monograma
  logo?: string
}

const WALLET_PROVIDERS: readonly ProviderOption<WalletProvider>[] = [
  { value: "mercado_pago", label: "Mercado Pago", group: "wallets", aliases: ["mp"], logo: "mercado_pago.svg" },
  { value: "uala", label: "Ualá", group: "wallets", logo: "uala.png" },
  { value: "naranja_x", label: "Naranja X", group: "wallets" },
  { value: "personal_pay", label: "Personal Pay", group: "wallets" },
  { value: "cuenta_dni", label: "Cuenta DNI", group: "wallets", aliases: ["banco provincia"] },
  { value: "modo", label: "MODO", group: "wallets" },
  { value: "brubank", label: "Brubank", group: "wallets", logo: "brubank.png" },
  { value: "claro_pay", label: "Claro Pay", group: "wallets" },
  { value: "prex", label: "Prex", group: "wallets" },
  { value: "arq", label: "ARQ (DolarApp)", group: "crypto", aliases: ["dolarapp", "dolar app"], logo: "arq.svg" },
  { value: "lemon", label: "Lemon", group: "crypto", aliases: ["lemon cash"], logo: "lemon.png" },
  { value: "belo", label: "Belo", group: "crypto", logo: "belo.png" },
  { value: "ripio", label: "Ripio", group: "crypto", logo: "ripio.png" },
  { value: "buenbit", label: "Buenbit", group: "crypto" },
  { value: "binance", label: "Binance", group: "crypto", logo: "binance.svg" },
  { value: "letsbit", label: "Letsbit", group: "crypto", logo: "letsbit.png" },
  { value: "astropay", label: "AstroPay", group: "international", logo: "astropay.png" },
  { value: "paypal", label: "PayPal", group: "international", logo: "paypal.svg" },
  { value: "wise", label: "Wise", group: "international", aliases: ["transferwise"], logo: "wise.svg" },
  { value: "payoneer", label: "Payoneer", group: "international", logo: "payoneer.svg" },
]

const CARD_BRANDS: readonly ProviderOption<CardBrand>[] = [
  { value: "visa", label: "Visa", group: "cards", logo: "visa.svg" },
  { value: "mastercard", label: "Mastercard", group: "cards", aliases: ["master"], logo: "mastercard.svg" },
  { value: "american_express", label: "American Express", group: "cards", aliases: ["amex"], logo: "american_express.svg" },
  { value: "naranja", label: "Naranja", group: "cards", aliases: ["tarjeta naranja"] },
  { value: "cabal", label: "Cabal", group: "cards" },
  { value: "diners_club", label: "Diners Club", group: "cards", aliases: ["diners"], logo: "diners_club.svg" },
  { value: "maestro", label: "Maestro", group: "cards", logo: "maestro.svg" },
]

const GROUP_LABELS: Record<ProviderGroup, string> = {
  wallets: "Billeteras",
  crypto: "Dólares y cripto",
  international: "Internacionales",
  cards: "Marcas",
}

// Valor del selector cuando la persona escribe el nombre a mano
const OTHER_PROVIDER = "other"

export { CARD_BRANDS, GROUP_LABELS, OTHER_PROVIDER, WALLET_PROVIDERS }
export type { CardBrand, ProviderGroup, ProviderOption, WalletProvider }
