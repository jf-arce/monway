// @vitest-environment node
import { expect, test } from "vitest"
import type { Member } from "@/features/households/api/households"
import { filterMembers } from "@/features/households/utils/filter-members"

function member(id: string, name: string, email: string, role: Member["role"]): Member {
  return { id, user_id: id, name, email, avatar_url: null, role, status: "active", is_me: false, email_verified: null }
}

const ANA = member("1", "Ana Paz", "ana@example.com", "owner")
const JOSE = member("2", "José Núñez", "jose@example.com", "admin")
const BETO = member("3", "", "beto@example.com", "viewer")
const LUCIA = member("4", "Lucía Gil", "lucia@example.com", "viewer")
const ALL = [ANA, JOSE, BETO, LUCIA]

test("sin filtros devuelve a todos", () => {
  expect(filterMembers(ALL, { query: "  ", roles: [] })).toEqual(ALL)
})

test("ignora mayúsculas y tildes", () => {
  expect(filterMembers(ALL, { query: "JOSE nunez", roles: [] })).toEqual([JOSE])
  expect(filterMembers(ALL, { query: "lucía", roles: [] })).toEqual([LUCIA])
})

test("acepta las palabras en cualquier orden", () => {
  expect(filterMembers(ALL, { query: "paz ana", roles: [] })).toEqual([ANA])
})

test("sin nombre, busca por email", () => {
  expect(filterMembers(ALL, { query: "beto@", roles: [] })).toEqual([BETO])
})

test("con nombre, no busca en el email", () => {
  expect(filterMembers(ALL, { query: "example", roles: [] })).toEqual([BETO])
})

test("varios roles suman", () => {
  expect(filterMembers(ALL, { query: "", roles: ["owner", "admin"] })).toEqual([ANA, JOSE])
})

test("búsqueda y roles se combinan", () => {
  expect(filterMembers(ALL, { query: "gil", roles: ["viewer", "admin"] })).toEqual([LUCIA])
  expect(filterMembers(ALL, { query: "ana", roles: ["viewer"] })).toEqual([])
})
