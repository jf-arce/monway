import { Ellipsis, House, Receipt, Wallet } from "lucide-react"
import { paths } from "@/config/paths"

export const NAV_ITEMS = [
  { path: paths.home, label: "Inicio", icon: House },
  { path: paths.expenses, label: "Gastos", icon: Receipt },
  { path: paths.income, label: "Ingresos", icon: Wallet },
  { path: paths.more, label: "Más", icon: Ellipsis },
]

export type NavItem = (typeof NAV_ITEMS)[number]

export const NAV_TEXT = {
  main: "Principal",
  addExpense: "Cargar gasto",
  collapse: "Contraer menú",
  expand: "Expandir menú",
  account: "Cuenta",
  signOut: "Cerrar sesión",
}
