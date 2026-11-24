import { apiClient } from "@/lib/api-client"
import { toCareRequest, toCareVisits, withArrangements, type CareVisit, type CareAssessmentRequestInput, type CareRequest } from "@/lib/care"

// Professional care endpoints (Lifecome-Backend src/modules/care/care.controller.ts).
// A care request is an "assessment request"; the plan drawn up from it is an "arrangement".
export const careService = {
  async createRequest(input: CareAssessmentRequestInput): Promise<CareRequest> {
    const { data } = await apiClient.post<unknown>("/care/assessment-requests", input)
    const request = toCareRequest(data)
    if (!request) throw new Error("Your care request was sent, but we couldn't show its details.")
    return request
  },

  /** The patient's care requests, newest first, each with any arrangement made from it */
  async getMine(): Promise<CareRequest[]> {
    const [requests, arrangements] = await Promise.all([
      apiClient.get<unknown>("/care/assessment-requests"),
      apiClient.get<unknown>("/care/arrangements"),
    ])
    return withArrangements(requests.data, arrangements.data)
  },

  /** The patient's care visits, from every arrangement */
  async getVisits(): Promise<CareVisit[]> {
    const { data } = await apiClient.get<unknown>("/care/visits")
    return toCareVisits(data)
  },

  /** Cancels one booked visit; the backend stores the reason on the visit for the care team */
  async cancelVisit(id: string, reason: string): Promise<void> {
    await apiClient.post(`/care/visits/${encodeURIComponent(id)}/cancel`, { reason })
  },

  /** The patient agrees to the proposed care package; the arrangement becomes active */
  async acceptArrangement(id: string): Promise<void> {
    await apiClient.post(`/care/arrangements/${encodeURIComponent(id)}/accept`)
  },

  async getRequest(id: string): Promise<CareRequest | null> {
    const { data } = await apiClient.get<unknown>(`/care/assessment-requests/${encodeURIComponent(id)}`)
    return toCareRequest(data)
  },
}
