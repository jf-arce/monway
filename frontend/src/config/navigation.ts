import { ArrowLeftRight, Ellipsis, House, type LucideIcon, Receipt, Wallet } from "lucide-react"
import type { Section, Space } from "@/config/paths"

type NavEntry = { section: Section; label: string; icon: LucideIcon }
type NavItem = NavEntry & { path: string; isActive: boolean }

const HOME: NavEntry = { section: "home", label: "Inicio", icon: House }
const EXPENSES: NavEntry = { section: "expenses", label: "Gastos", icon: Receipt }
const INCOME: NavEntry = { section: "income", label: "Ingresos", icon: Wallet }
const TRANSACTIONS: NavEntry = { section: "transactions", label: "Movimientos", icon: ArrowLeftRight }
const MORE: NavEntry = { section: "more", label: "Más", icon: Ellipsis }

export const NAV_ENTRIES: Record<Space["kind"], readonly NavEntry[]> = {
  personal: [HOME, EXPENSES, INCOME, MORE],
  household: [HOME, EXPENSES, TRANSACTIONS, MORE],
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
