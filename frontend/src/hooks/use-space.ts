import { useParams } from "react-router"
import { PERSONAL, householdSpace, type Space } from "@/config/paths"

// El espacio activo sale de la URL, no se guarda en ningún lado
function useSpace(): Space {
  const { householdId } = useParams()
  return householdId ? householdSpace(householdId) : PERSONAL
}

export { useSpace }
