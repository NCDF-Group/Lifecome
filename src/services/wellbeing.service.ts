import { apiClient } from "@/lib/api-client"

export interface WellbeingPlanStep {
  id: string
  key: string
  title: string
  description: string
  completedAt: string | null
}

export interface WellbeingCheckIn {
  id: string
  /** 1 (needs support) to 5 (going well) */
  rating: number
  wentWell: string | null
  helpWith: string | null
  /** Set once the wellbeing team has read it */
  reviewedAt: string | null
  createdAt: string
}

export interface WellbeingPlanSummary {
  /** Null until the patient sets a goal */
  plan: {
    id: string
    goal: string
    steps: WellbeingPlanStep[]
    stepsCompleted: number
    stepsTotal: number
  } | null
  latestCheckIn: WellbeingCheckIn | null
}

export const wellbeingService = {
  async getPlan(): Promise<WellbeingPlanSummary> {
    const { data } = await apiClient.get<WellbeingPlanSummary>("/wellbeing/plan")
    return data
  },

  /** Creates the plan, with its steps, on the first save; afterwards only changes the goal */
  async savePlan(goal: string): Promise<WellbeingPlanSummary> {
    const { data } = await apiClient.put<WellbeingPlanSummary>("/wellbeing/plan", { goal })
    return data
  },

  async updateStep(stepId: string, completed: boolean): Promise<WellbeingPlanSummary> {
    const { data } = await apiClient.patch<WellbeingPlanSummary>(`/wellbeing/plan/steps/${encodeURIComponent(stepId)}`, { completed })
    return data
  },

  async submitCheckIn(input: { rating: number; wentWell?: string; helpWith?: string }): Promise<WellbeingCheckIn> {
    const { data } = await apiClient.post<WellbeingCheckIn>("/wellbeing/check-ins", input)
    return data
  },
}
