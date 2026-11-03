import { apiClient } from "@/lib/api-client"
import { toCareRequest, toCareRequests, type CareRequest, type CreateCareRequestInput } from "@/lib/care"

/**
 * Proposed endpoints for professional care. They don't exist in the API yet, so until the
 * backend adds them these calls fail and the screens show their error states.
 *
 *   POST /care-requests          body: CreateCareRequestInput      → the new CareRequest
 *   GET  /me/care-requests                                         → the patient's CareRequests, newest first
 *   GET  /care-requests/{id}                                       → one CareRequest, with its assessment and proposal
 *
 * A CareRequest carries its reference, status, any arranged assessment and any care proposal
 * (see lib/care.ts for the fields the screens read).
 */
export const careService = {
  async createRequest(input: CreateCareRequestInput): Promise<CareRequest> {
    const { data } = await apiClient.post<unknown>("/care-requests", input)
    const request = toCareRequest(data)
    if (!request) throw new Error("The care request was sent, but the response couldn't be read.")
    return request
  },

  async getMine(): Promise<CareRequest[]> {
    const { data } = await apiClient.get<unknown>("/me/care-requests")
    return toCareRequests(data)
  },

  async getRequest(id: string): Promise<CareRequest | null> {
    const { data } = await apiClient.get<unknown>(`/care-requests/${encodeURIComponent(id)}`)
    return toCareRequest(data)
  },
}
