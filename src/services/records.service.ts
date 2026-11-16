import { apiClient } from "@/lib/api-client"
import {
  toCarePlans,
  toClinicalResult,
  toConsultationDetail,
  toHealthRecords,
  toMenopauseAssessments,
  toPrescription,
  toReferral,
  type CarePlan,
  type ClinicalResult,
  type ConsultationDetail,
  type HealthRecords,
  type MenopauseAssessment,
  type MenopauseAssessmentInput,
  type Prescription,
  type Referral,
} from "@/lib/records"

function orThrow<T>(value: T | null, message: string): T {
  if (!value) throw new Error(message)
  return value
}

// The patient's own health record (Lifecome-Backend src/modules/clinical-records/patient-records.controller.ts)
export const recordsService = {
  /** Consultations, care plans, prescriptions, referrals and reviewed results, newest first */
  async getMine(): Promise<HealthRecords> {
    const { data } = await apiClient.get<unknown>("/me/records")
    return toHealthRecords(data)
  },

  /** One consultation, with its signed notes and anything issued at it */
  async getConsultation(id: string): Promise<ConsultationDetail> {
    const { data } = await apiClient.get<unknown>(`/me/encounters/${encodeURIComponent(id)}`)
    const detail = toConsultationDetail(data)
    if (!detail) throw new Error("We couldn't read this consultation.")
    return detail
  },

  async getPrescription(id: string): Promise<Prescription> {
    const { data } = await apiClient.get<unknown>(`/me/prescriptions/${encodeURIComponent(id)}`)
    return orThrow(toPrescription(data), "We couldn't read this prescription.")
  },

  async getReferral(id: string): Promise<Referral> {
    const { data } = await apiClient.get<unknown>(`/me/referrals/${encodeURIComponent(id)}`)
    return orThrow(toReferral(data), "We couldn't read this referral.")
  },

  /** A result a clinician has reviewed */
  async getResult(id: string): Promise<ClinicalResult> {
    const { data } = await apiClient.get<unknown>(`/me/diagnostic-results/${encodeURIComponent(id)}`)
    return orThrow(toClinicalResult(data), "We couldn't read this result.")
  },

  async getCarePlans(): Promise<CarePlan[]> {
    const { data } = await apiClient.get<unknown>("/me/care-plans")
    return toCarePlans(data)
  },

  /** Sends the menopause assessment questionnaire for a clinician to review */
  async submitMenopauseAssessment(input: MenopauseAssessmentInput): Promise<void> {
    await apiClient.post("/gp/menopause/assessments", input)
  },

  /** Menopause assessments and the clinician's review of each (src/modules/gp/gp.controller.ts) */
  async getMenopauseAssessments(): Promise<MenopauseAssessment[]> {
    const { data } = await apiClient.get<unknown>("/gp/menopause/assessments")
    return toMenopauseAssessments(data)
  },
}
