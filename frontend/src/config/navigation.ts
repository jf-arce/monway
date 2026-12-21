import { ArrowLeftRight, CreditCard, Ellipsis, House, type LucideIcon, Receipt, Users, Wallet } from "lucide-react"
import type { Section, Space } from "@/config/paths"

type NavEntry = { section: Section; label: string; icon: LucideIcon }
type NavItem = NavEntry & { path: string; isActive: boolean }

const HOME: NavEntry = { section: "home", label: "Inicio", icon: House }
const EXPENSES: NavEntry = { section: "expenses", label: "Gastos", icon: Receipt }
const INCOME: NavEntry = { section: "income", label: "Ingresos", icon: Wallet }
const TRANSACTIONS: NavEntry = { section: "transactions", label: "Movimientos", icon: ArrowLeftRight }
const MORE: NavEntry = { section: "more", label: "Más", icon: Ellipsis }
const PAYMENT_METHODS: NavEntry = { section: "payment-methods", label: "Medios de pago", icon: CreditCard }
const HOUSEHOLD: NavEntry = { section: "members", label: "Hogar", icon: Users }

export const NAV_ENTRIES: Record<Space["kind"], readonly NavEntry[]> = {
  personal: [HOME, EXPENSES, INCOME, MORE],
  household: [HOME, EXPENSES, TRANSACTIONS, MORE],
}

// En el sidebar entran las secciones que el celular agrupa en Más
export const SIDEBAR_ENTRIES: Record<Space["kind"], readonly NavEntry[]> = {
  personal: [HOME, EXPENSES, INCOME, TRANSACTIONS, PAYMENT_METHODS],
  household: [HOME, EXPENSES, TRANSACTIONS, HOUSEHOLD],
}

export type { NavItem }

export const NAV_TEXT = {
  main: "Principal",
  addExpense: "Cargar gasto",
  collapse: "Contraer menú",
  expand: "Expandir menú",
  myAccount: "Mi cuenta",
  settings: "Configuración",
  signOut: "Cerrar sesión",
}
