// Iniciales de nombre y apellido, o la del email si no hay ninguno
function initials({ firstName, lastName, email }: { firstName?: string; lastName?: string; email?: string }) {
  const fromName = [firstName, lastName].map((name) => name?.trim().charAt(0) ?? "").join("")
  return (fromName || (email?.charAt(0) ?? "")).toUpperCase()
}

export { initials }
