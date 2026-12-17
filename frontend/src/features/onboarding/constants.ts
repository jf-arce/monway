import { type OnboardingStep } from "@/config/paths"

const STEP_LABELS: Record<OnboardingStep, string> = {
  "payment-methods": "¿Con qué pagás?",
  expenses: "Tus gastos",
  income: "Tus ingresos",
}

const STEP_HELP: Record<OnboardingStep, string> = {
  "payment-methods": "Agregá los medios que más usás. Después podés sumar otros desde Medios de pago.",
  expenses: "Empezá por los que se repiten, como alquiler, servicios o suscripciones. Después podés sumar más desde Gastos.",
  income: "Agregá lo que cobrás hoy. Después podés cambiarlo desde Ingresos.",
}

const PENDING_LABELS: Record<OnboardingStep, string> = {
  "payment-methods": "Agregá tus medios de pago",
  expenses: "Cargá tus gastos",
  income: "Contanos qué ingresos tenés",
}

const ONBOARDING = {
  pendingTitle: "Completá tu configuración",
  hide: "No mostrar más",
  hideFailed: "No pudimos ocultar la tarjeta. Probá de nuevo.",
  later: "Terminar después",
  stepsLabel: "Pasos",
  stepDone: "(hecho)",
  doneTitle: "Todo listo",
  doneAnnouncement: "Listo, te llevamos al inicio.",
  doneAll: "Ya tenés lo básico. Podés cambiar todo cuando quieras desde sus pantallas.",
  donePending: "Lo que quedó pendiente lo podés completar ahora o más tarde desde Inicio.",
  stepLoaded: "Cargado",
  stepPending: "Pendiente",
  edit: "Editar",
  complete: "Completar",
  goHome: "Confirmar e ir al inicio",
  loadFailed: "No pudimos comprobar qué cargaste. Recargá la página.",
  saveFailed: "No pudimos guardar. Probá de nuevo.",
  stepOf: (current: number, total: number) => `Paso ${current} de ${total}`,
  welcomeTitle: "Armemos tu configuración",
  welcomeDescription: "Son 3 pasos cortos. Podés saltear cualquiera y completarlo después desde Inicio.",
  privacy: "Nunca te pedimos números completos de tarjeta, ni códigos de seguridad ni claves.",
  start: "Empezar",
  skipAll: "Lo hago después",
  back: "Atrás",
  skipStep: "Saltear paso",
  next: "Continuar",
  finish: "Terminar",
  nextBlocked: {
    "payment-methods": "Agregá al menos un medio para continuar, o salteá este paso.",
    expenses: "Agregá al menos un gasto para continuar, o salteá este paso.",
    income: "Cargá un ingreso o indicá que no tenés para terminar, o salteá este paso.",
  } satisfies Record<OnboardingStep, string>,
}

export { ONBOARDING, PENDING_LABELS, STEP_HELP, STEP_LABELS }
