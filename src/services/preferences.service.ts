import { apiClient } from "@/lib/api-client"

/** Profile > Notifications ("Stay informed") and the optional choices in Privacy & permissions */
export interface Preferences {
  appointmentReminders: boolean
  teamMessages: boolean
  orderUpdates: boolean
  policyUpdates: boolean
  personalisedSuggestions: boolean
  productUpdates: boolean
}

export type PreferenceKey = keyof Preferences

const KEYS: PreferenceKey[] = ["appointmentReminders", "teamMessages", "orderUpdates", "policyUpdates", "personalisedSuggestions", "productUpdates"]

function toPreferences(raw: unknown): Preferences {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
  const missing = KEYS.filter((key) => typeof source[key] !== "boolean")
  if (missing.length > 0) throw new Error("We couldn't read your preferences.")
  return Object.fromEntries(KEYS.map((key) => [key, source[key]])) as unknown as Preferences
}

// Lifecome-Backend src/modules/patient-preferences/patient-preferences.controller.ts
export const preferencesService = {
  async get(): Promise<Preferences> {
    const { data } = await apiClient.get<unknown>("/me/preferences")
    return toPreferences(data)
  },

  /** Changes only the choices passed */
  async update(changes: Partial<Preferences>): Promise<Preferences> {
    const { data } = await apiClient.patch<unknown>("/me/preferences", changes)
    return toPreferences(data)
  },
}
