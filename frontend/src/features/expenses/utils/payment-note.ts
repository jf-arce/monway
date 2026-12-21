import { FULL_NUMBER } from "@/features/expenses/schemas/expense-schema"

// El pago lleva el nombre del gasto como nota, salvo que tenga un número tan largo como el de una tarjeta: la nota no lo acepta
const paymentNote = (name: string) => (FULL_NUMBER.test(name) ? "" : name)

export { paymentNote }
