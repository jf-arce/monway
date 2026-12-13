// El backend manda el nombre completo; el avatar necesita las iniciales de nombre y apellido
function nameParts(fullName: string) {
  const [firstName = "", ...rest] = fullName.trim().split(/\s+/)
  return { firstName, lastName: rest.join(" ") }
}

export { nameParts }
