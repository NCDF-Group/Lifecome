import { apiClient } from "@/lib/api-client"
import type { ConsultationJoinCredentials } from "@/services/appointment.service"

export type TeamCallStatus = "ringing" | "connected" | "declined" | "missed" | "cancelled" | "ended"

/** A video call placed to the patient by the LifeCome team, outside any appointment */
export interface TeamCall {
  id: string
  status: TeamCallStatus
  callerName: string
  createdAt: string
  /** When the call stops ringing and counts as missed */
  ringsUntil: string
  answeredAt: string | null
  endedAt: string | null
}

export const ENDED_CALL_STATUSES: TeamCallStatus[] = ["declined", "missed", "cancelled", "ended"]

const callPath = (id: string) => `/me/calls/${encodeURIComponent(id)}`

export const callService = {
  /** The call ringing for the patient right now, if any */
  async incoming(): Promise<TeamCall | null> {
    const { data } = await apiClient.get<{ call: TeamCall | null }>("/me/calls/incoming")
    return data.call
  },

  async get(id: string): Promise<TeamCall> {
    const { data } = await apiClient.get<TeamCall>(callPath(id))
    return data
  },

  /** Answers a ringing call (or rejoins an answered one) and returns the pass into its video room */
  async answer(id: string): Promise<{ call: TeamCall; credentials: ConsultationJoinCredentials }> {
    const { data } = await apiClient.post<{ call: TeamCall; credentials: ConsultationJoinCredentials }>(`${callPath(id)}/answer`)
    return data
  },

  async decline(id: string): Promise<TeamCall> {
    const { data } = await apiClient.post<TeamCall>(`${callPath(id)}/decline`)
    return data
  },

  async end(id: string): Promise<TeamCall> {
    const { data } = await apiClient.post<TeamCall>(`${callPath(id)}/end`)
    return data
  },
}
