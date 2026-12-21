import { SUGGESTIONS } from "@/features/recurring-expenses/constants"

type CategoryRef = { id: string; slug: string }

// El nombre y la categoría que trae una sugerencia; sin sugerencia (o desconocida), nada
function suggestionValues(name: string | null, categories: readonly CategoryRef[]) {
  const suggestion = SUGGESTIONS.find((candidate) => candidate.name === name)
  if (!suggestion) return undefined
  return {
    name: suggestion.name,
    amount_kind: suggestion.kind,
    category_id: categories.find((category) => category.slug === suggestion.category)?.id ?? "",
  }
}

export { suggestionValues }
