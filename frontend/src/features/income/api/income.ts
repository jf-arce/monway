import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { PERSONAL } from "@/config/paths"
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client"

type IncomeSource = components["schemas"]["IncomeSourceOut"]
type IncomeSourceBody = components["schemas"]["FixedIncomeIn"] | components["schemas"]["VariesIncomeIn"]
type IncomeKind = components["schemas"]["IncomeKind"]
type IncomeFrequency = IncomeSource["frequency"]

// Los ingresos son solo de Personal
const incomeSourcesQuery = queryOptions({
  queryKey: ["income-sources"],
  queryFn: () => apiGet<IncomeSource[]>("income-sources", PERSONAL),
})

const createIncomeSource = (body: IncomeSourceBody) => apiPost<IncomeSource>("income-sources", body, PERSONAL)

const updateIncomeSource = (id: string, body: IncomeSourceBody) =>
  apiPatch<IncomeSource>(`income-sources/${id}`, body, PERSONAL)

const deleteIncomeSource = (id: string) => apiDelete(`income-sources/${id}`, PERSONAL)

export { createIncomeSource, deleteIncomeSource, incomeSourcesQuery, updateIncomeSource }
export type { IncomeFrequency, IncomeKind, IncomeSource, IncomeSourceBody }
