const MAX_NAMES = 3

// "A", "A y B", "A, B y C" y, con más, "A, B, C y 2 más"
function listNames(names: readonly string[]): string {
  if (names.length <= MAX_NAMES) {
    const last = names.at(-1)
    if (names.length < 2 || last === undefined) return names.join("")
    return `${names.slice(0, -1).join(", ")} y ${last}`
  }
  return `${names.slice(0, MAX_NAMES).join(", ")} y ${names.length - MAX_NAMES} más`
}

export { listNames }
