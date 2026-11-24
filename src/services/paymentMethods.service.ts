import { apiClient } from "@/lib/api-client"
import { unwrapList } from "@/lib/utils"

/** A card the patient saved at Stripe (Lifecome-Backend src/modules/payment-methods). The full number never reaches LifeCome. */
export interface SavedCard {
  id: string
  /** Stripe's brand code, e.g. "visa" or "mastercard" */
  brand: string
  last4: string
  expMonth: number
  expYear: number
  /** "apple_pay", "google_pay", … when saved from a wallet */
  wallet: string | null
}

function toSavedCard(raw: unknown): SavedCard | null {
  if (!raw || typeof raw !== "object") return null
  const source = raw as Record<string, unknown>
  if (typeof source.id !== "string" || typeof source.last4 !== "string") return null
  return {
    id: source.id,
    brand: typeof source.brand === "string" ? source.brand : "unknown",
    last4: source.last4,
    expMonth: typeof source.expMonth === "number" ? source.expMonth : 0,
    expYear: typeof source.expYear === "number" ? source.expYear : 0,
    wallet: typeof source.wallet === "string" ? source.wallet : null,
  }
}

const toSavedCards = (data: unknown) =>
  unwrapList(data).map(toSavedCard).filter((card): card is SavedCard => card !== null)

const BASE = "/me/payment-methods"

export const paymentMethodsService = {
  async list(): Promise<SavedCard[]> {
    const { data } = await apiClient.get<unknown>(BASE)
    return toSavedCards(data)
  },

  /** Stripe's secure page for adding a card, to send the patient to. Nothing is charged. */
  async startSetup(): Promise<string> {
    const { data } = await apiClient.post<{ url?: string }>(`${BASE}/setup`)
    if (!data?.url) throw new Error("We couldn't open the page to add a card. Please try again.")
    return data.url
  },

  /** Finishes adding the card once the patient is back from Stripe */
  async confirmSetup(sessionId: string): Promise<SavedCard[]> {
    const { data } = await apiClient.post<unknown>(`${BASE}/setup/confirm`, { sessionId })
    return toSavedCards(data)
  },

  async remove(id: string): Promise<SavedCard[]> {
    const { data } = await apiClient.delete<unknown>(`${BASE}/${encodeURIComponent(id)}`)
    return toSavedCards(data)
  },
}
