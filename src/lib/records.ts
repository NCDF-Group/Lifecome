import { unwrapList } from "./utils"

// The patient's own clinical record (Lifecome-Backend src/modules/clinical-records/patient-records.controller.ts)
// and menopause assessments (src/modules/gp/gp.controller.ts)

export interface Consultation {
  id: string
  providerName: string
  providerSpecialty: string | null
  occurredAt: string
}

export interface ConsultationNote {
  id: string
  body: string
  signedAt: string | null
  /** A correction to an earlier note, which stays in the record */
  amendsNoteId: string | null
}

export type CarePlanStatus = "active" | "superseded" | "completed"

export interface CarePlan {
  id: string
  encounterId: string
  version: string
  status: CarePlanStatus
  summary: string
  followUpDueAt: string | null
  createdAt: string
  providerName: string | null
}

export type PrescriptionStatus = "issued" | "sent_to_pharmacy" | "dispensed" | "cancelled"

export interface Prescription {
  id: string
  encounterId: string
  reference: string | null
  status: PrescriptionStatus
  medicationName: string
  instructions: string
  pharmacy: string | null
  createdAt: string
  prescribedByName: string | null
}

export type ReferralStatus = "sent" | "accepted" | "appointment_arranged" | "completed" | "declined"

export interface Referral {
  id: string
  encounterId: string
  reference: string | null
  status: ReferralStatus
  specialty: string | null
  reason: string
  referredToDescription: string
  nextStep: string | null
  createdAt: string
  referredByName: string | null
}

export interface ClinicalResult {
  id: string
  encounterId: string | null
  testName: string
  originatingProviderName: string | null
  reviewedByName: string | null
  resultSummary: string | null
  receivedAt: string
  reviewedAt: string | null
}

export interface ConsultationDetail {
  consultation: Consultation
  notes: ConsultationNote[]
  carePlans: CarePlan[]
  prescriptions: Prescription[]
  referrals: Referral[]
}

export interface HealthRecords {
  consultations: Consultation[]
  carePlans: CarePlan[]
  prescriptions: Prescription[]
  referrals: Referral[]
  results: ClinicalResult[]
}

export type MenopauseStatus = "submitted" | "under_clinician_review" | "reviewed"

export interface MenopauseAssessment {
  id: string
  status: MenopauseStatus
  goals: string | null
  clinicianFeedback: string | null
  createdAt: string
  updatedAt: string
}

/** What the patient sends with a menopause assessment (MenopauseAssessmentDto) */
export interface MenopauseAssessmentInput {
  /** Free-form answers; the API stores them as given */
  symptoms: Record<string, string>
  hrtHistory?: string
  medicalHistory?: string
  currentMedications?: string
  goals?: string
}

export const CARE_PLAN_STATUS_LABELS: Record<CarePlanStatus, string> = {
  active: "Active",
  superseded: "Replaced by a newer plan",
  completed: "Completed",
}

export const PRESCRIPTION_STATUS_LABELS: Record<PrescriptionStatus, string> = {
  issued: "Issued",
  sent_to_pharmacy: "Sent to pharmacy",
  dispensed: "Dispensed",
  cancelled: "Cancelled",
}

export const REFERRAL_STATUS_LABELS: Record<ReferralStatus, string> = {
  sent: "Awaiting arrangement",
  accepted: "Accepted",
  appointment_arranged: "Appointment arranged",
  completed: "Completed",
  declined: "Not accepted",
}

export const MENOPAUSE_STATUS_LABELS: Record<MenopauseStatus, string> = {
  submitted: "Assessment received",
  under_clinician_review: "With your clinician",
  reviewed: "Reviewed",
}

// ─── Response mapping ────────────────────────────────────────────────────────

type Raw = Record<string, unknown>
const asObject = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null)
const str = (source: Raw | null, key: string) => {
  const value = source?.[key]
  return typeof value === "string" && value.trim() ? value : null
}
const mapList = <T>(data: unknown, map: (raw: unknown) => T | null) =>
  unwrapList(data)
    .map(map)
    .filter((item): item is T => item !== null)

export function toConsultation(raw: unknown): Consultation | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const occurredAt = str(source, "occurredAt")
  if (!id || !occurredAt) return null
  return { id, providerName: str(source, "providerName") ?? "Your clinician", providerSpecialty: str(source, "providerSpecialty"), occurredAt }
}

function toNote(raw: unknown): ConsultationNote | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const body = str(source, "body")
  if (!id || !body) return null
  return { id, body, signedAt: str(source, "signedAt"), amendsNoteId: str(source, "amendsNoteId") }
}

function toCarePlan(raw: unknown): CarePlan | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const summary = str(source, "summary")
  const createdAt = str(source, "createdAt")
  if (!id || !summary || !createdAt) return null
  const status = str(source, "status") as CarePlanStatus | null
  return {
    id,
    encounterId: str(source, "encounterId") ?? "",
    version: str(source, "version") ?? "1",
    status: status && status in CARE_PLAN_STATUS_LABELS ? status : "active",
    summary,
    followUpDueAt: str(source, "followUpDueAt"),
    createdAt,
    providerName: str(source, "providerName"),
  }
}

export function toPrescription(raw: unknown): Prescription | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const medicationName = str(source, "medicationName")
  const createdAt = str(source, "createdAt")
  if (!id || !medicationName || !createdAt) return null
  const status = str(source, "status")
  return {
    id,
    encounterId: str(source, "encounterId") ?? "",
    reference: str(source, "reference"),
    status: status && status in PRESCRIPTION_STATUS_LABELS ? (status as PrescriptionStatus) : "issued",
    medicationName,
    instructions: str(source, "instructions") ?? "",
    pharmacy: str(source, "pharmacy"),
    createdAt,
    prescribedByName: str(source, "prescribedByName"),
  }
}

export function toReferral(raw: unknown): Referral | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const createdAt = str(source, "createdAt")
  if (!id || !createdAt) return null
  const status = str(source, "status")
  return {
    id,
    encounterId: str(source, "encounterId") ?? "",
    reference: str(source, "reference"),
    status: status && status in REFERRAL_STATUS_LABELS ? (status as ReferralStatus) : "sent",
    specialty: str(source, "specialty"),
    reason: str(source, "reason") ?? "",
    referredToDescription: str(source, "referredToDescription") ?? "",
    nextStep: str(source, "nextStep"),
    createdAt,
    referredByName: str(source, "referredByName"),
  }
}

/** Only results a clinician has reviewed are shown to the patient */
export function toClinicalResult(raw: unknown): ClinicalResult | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const receivedAt = str(source, "receivedAt")
  if (!id || !receivedAt || str(source, "reviewStatus") !== "reviewed") return null
  return {
    id,
    encounterId: str(source, "encounterId"),
    testName: str(source, "testName") ?? "Test result",
    originatingProviderName: str(source, "originatingProviderName"),
    reviewedByName: str(source, "reviewedByName"),
    resultSummary: str(source, "resultSummary"),
    receivedAt,
    reviewedAt: str(source, "reviewedAt"),
  }
}

export function toHealthRecords(data: unknown): HealthRecords {
  const source = asObject(data)
  return {
    consultations: mapList(source?.encounters, toConsultation),
    carePlans: mapList(source?.carePlans, toCarePlan),
    prescriptions: mapList(source?.prescriptions, toPrescription),
    referrals: mapList(source?.referrals, toReferral),
    results: mapList(source?.diagnosticResults, toClinicalResult),
  }
}

export function toConsultationDetail(data: unknown): ConsultationDetail | null {
  const source = asObject(data)
  const consultation = toConsultation(source?.encounter)
  if (!consultation) return null
  return {
    consultation,
    notes: mapList(source?.notes, toNote),
    carePlans: mapList(source?.carePlans, toCarePlan),
    prescriptions: mapList(source?.prescriptions, toPrescription),
    referrals: mapList(source?.referrals, toReferral),
  }
}

export const toCarePlans = (data: unknown) => mapList(data, toCarePlan)

const MENOPAUSE_STATUSES = Object.keys(MENOPAUSE_STATUS_LABELS)

function toMenopauseAssessment(raw: unknown): MenopauseAssessment | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const createdAt = str(source, "createdAt")
  if (!id || !createdAt) return null
  const status = str(source, "status")
  return {
    id,
    status: status && MENOPAUSE_STATUSES.includes(status) ? (status as MenopauseStatus) : "submitted",
    goals: str(source, "goals"),
    clinicianFeedback: str(source, "clinicianFeedback"),
    createdAt,
    updatedAt: str(source, "updatedAt") ?? createdAt,
  }
}

export const toMenopauseAssessments = (data: unknown) => mapList(data, toMenopauseAssessment)

// ─── Updates feed ────────────────────────────────────────────────────────────

export type RecordUpdateKind = "consultation" | "prescription" | "referral" | "result" | "care_plan"

export interface RecordUpdate {
  key: string
  /** The record's own id, for its detail page */
  id: string
  kind: RecordUpdateKind
  title: string
  description: string
  at: string
  /** The consultation it came from, when there is one */
  consultationId: string | null
}

/** Everything professionals have added to the record, newest first */
export function recordUpdates(records: HealthRecords): RecordUpdate[] {
  const updates: RecordUpdate[] = [
    ...records.consultations.map((item) => ({
      key: `consultation-${item.id}`,
      id: item.id,
      kind: "consultation" as const,
      title: "Consultation summary",
      description: item.providerName,
      at: item.occurredAt,
      consultationId: item.id,
    })),
    ...records.prescriptions.map((item) => ({
      key: `prescription-${item.id}`,
      id: item.id,
      kind: "prescription" as const,
      title: `Prescription: ${item.medicationName}`,
      description: item.prescribedByName ?? "Issued by your clinician",
      at: item.createdAt,
      consultationId: item.encounterId || null,
    })),
    ...records.referrals.map((item) => ({
      key: `referral-${item.id}`,
      id: item.id,
      kind: "referral" as const,
      title: "Referral",
      description: item.referredToDescription || item.reason,
      at: item.createdAt,
      consultationId: item.encounterId || null,
    })),
    ...records.results.map((item) => ({
      key: `result-${item.id}`,
      id: item.id,
      kind: "result" as const,
      title: `Result: ${item.testName}`,
      description: item.originatingProviderName ?? "Reviewed by your clinician",
      at: item.reviewedAt ?? item.receivedAt,
      consultationId: null,
    })),
    ...records.carePlans.map((item) => ({
      key: `care-plan-${item.id}`,
      id: item.id,
      kind: "care_plan" as const,
      title: "Care plan",
      description: item.providerName ?? "From your clinician",
      at: item.createdAt,
      consultationId: item.encounterId || null,
    })),
  ]
  return updates.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}
