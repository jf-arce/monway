import type { components } from "@/api/schema"

type WalletProvider = components["schemas"]["WalletProvider"]
type CardBrand = components["schemas"]["CardBrand"]
type Bank = components["schemas"]["Bank"]

type ProviderGroup = "wallets" | "crypto" | "international" | "cards" | "banks"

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

const BANKS: readonly ProviderOption<Bank>[] = [
  { value: "nacion", label: "Banco Nación", group: "banks", aliases: ["bna", "nacion"], logo: "bank_nacion.png" },
  { value: "provincia", label: "Banco Provincia", group: "banks", aliases: ["bapro", "provincia"], logo: "bank_provincia.png" },
  { value: "ciudad", label: "Banco Ciudad", group: "banks", aliases: ["ciudad"], logo: "bank_ciudad.png" },
  { value: "galicia", label: "Galicia", group: "banks", aliases: ["banco galicia"], logo: "bank_galicia.png" },
  { value: "santander", label: "Santander", group: "banks", aliases: ["banco santander", "santander rio"], logo: "bank_santander.png" },
  { value: "bbva", label: "BBVA", group: "banks", aliases: ["frances", "banco frances"], logo: "bank_bbva.svg" },
  { value: "macro", label: "Macro", group: "banks", aliases: ["banco macro"], logo: "bank_macro.png" },
  { value: "icbc", label: "ICBC", group: "banks", logo: "bank_icbc.png" },
  { value: "hsbc", label: "HSBC", group: "banks", logo: "bank_hsbc.svg" },
  { value: "itau", label: "Itaú", group: "banks", logo: "bank_itau.svg" },
  { value: "supervielle", label: "Supervielle", group: "banks", aliases: ["banco supervielle"] },
  { value: "patagonia", label: "Banco Patagonia", group: "banks", aliases: ["patagonia"] },
  { value: "credicoop", label: "Credicoop", group: "banks", aliases: ["banco credicoop"] },
  { value: "comafi", label: "Comafi", group: "banks", aliases: ["banco comafi"], logo: "bank_comafi.svg" },
  { value: "hipotecario", label: "Banco Hipotecario", group: "banks", aliases: ["hipotecario"], logo: "bank_hipotecario.png" },
]

// Las marcas que van como botones; el resto se busca en una lista detrás de "Otra"
const FEATURED_CARD_BRANDS: readonly CardBrand[] = ["visa", "mastercard", "american_express"]

const GROUP_LABELS: Record<ProviderGroup, string> = {
  wallets: "Billeteras",
  crypto: "Dólares y cripto",
  international: "Internacionales",
  cards: "Marcas",
  banks: "Bancos",
}

// Valor del selector cuando la persona escribe el nombre a mano
const OTHER_PROVIDER = "other"

export { BANKS, CARD_BRANDS, FEATURED_CARD_BRANDS, GROUP_LABELS, OTHER_PROVIDER, WALLET_PROVIDERS }
export type { Bank, CardBrand, ProviderGroup, ProviderOption, WalletProvider }
