import { unwrapList } from "./utils"

// ─── Proposed care-request API ───────────────────────────────────────────────
// The backend has no care endpoints yet. The screens are built against this contract
// (see services/care.service.ts), and the responses are read defensively, so once the real
// payloads are confirmed only this file and the service need tightening.

export const SUPPORT_TYPES = [
  { value: "personal_care", label: "Personal care" },
  { value: "help_at_home", label: "Help at home" },
  { value: "companionship", label: "Companionship" },
  { value: "respite", label: "Respite support" },
  { value: "other", label: "Something else" },
] as const

export const PREFERRED_DAYS = [
  { value: "weekdays", label: "Weekdays" },
  { value: "mon_wed_fri", label: "Monday, Wednesday and Friday" },
  { value: "tue_thu", label: "Tuesday and Thursday" },
  { value: "weekends", label: "Weekends" },
  { value: "every_day", label: "Every day" },
  { value: "flexible", label: "I'm flexible" },
] as const

export const PREFERRED_TIMES = [
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
  { value: "overnight", label: "Overnight" },
  { value: "flexible", label: "I'm flexible" },
] as const

export const START_WINDOWS = [
  { value: "asap", label: "As soon as possible" },
  { value: "two_weeks", label: "Within two weeks" },
  { value: "one_month", label: "Within a month" },
  { value: "not_sure", label: "I'm not sure yet" },
] as const

type Value<T extends readonly { value: string }[]> = T[number]["value"]
export type SupportType = Value<typeof SUPPORT_TYPES>
export type PreferredDays = Value<typeof PREFERRED_DAYS>
export type PreferredTime = Value<typeof PREFERRED_TIMES>
export type StartWindow = Value<typeof START_WINDOWS>

const labelFrom = (options: readonly { value: string; label: string }[], value: string | null) =>
  options.find((option) => option.value === value)?.label ?? value ?? "Not given"

export const supportLabel = (value: string | null) => labelFrom(SUPPORT_TYPES, value)
export const daysLabel = (value: string | null) => labelFrom(PREFERRED_DAYS, value)
export const timeLabel = (value: string | null) => labelFrom(PREFERRED_TIMES, value)

export interface CreateCareRequestInput {
  recipient: "self" | "other"
  recipientName: string
  postcode: string
  /** Required when the request is for someone else */
  permissionToShare: boolean
  supportType: SupportType
  supportDetails: string
  accessPreferences?: string
  preferredDays: PreferredDays
  preferredTime: PreferredTime
  startWindow: StartWindow
  contactNumber: string
  contactConsent: boolean
}

export type CareRequestStatus =
  | "submitted"
  | "assessment_scheduled"
  | "assessment_completed"
  | "proposal_ready"
  | "agreed"
  | "active"
  | "closed"
  | "cancelled"

export type AssessmentFormat = "telephone" | "video" | "home_visit"

export interface CareAssessment {
  coordinatorName: string | null
  startsAt: string | null
  format: AssessmentFormat | null
  contactNumber: string | null
}

export type ProposalStatus = "for_review" | "accepted" | "change_requested"

export interface CareProposal {
  status: ProposalStatus
  serviceName: string | null
  visitsPerWeek: number | null
  hoursPerVisit: number | null
  hourlyRateMinor: number | null
  weeklyTotalMinor: number | null
  currency: string
  proposedStartDate: string | null
}

export interface CareRequest {
  id: string
  reference: string
  status: CareRequestStatus
  createdAt: string | null
  recipient: "self" | "other"
  recipientName: string | null
  supportType: string | null
  preferredDays: string | null
  preferredTime: string | null
  assessment: CareAssessment | null
  proposal: CareProposal | null
  /** The conversation with the coordinator, when the API links one */
  messageThreadId: string | null
}

// ─── Status ──────────────────────────────────────────────────────────────────

export const STATUS_LABELS: Record<CareRequestStatus, string> = {
  submitted: "Awaiting coordinator review",
  assessment_scheduled: "Assessment booked",
  assessment_completed: "Preparing your proposal",
  proposal_ready: "Proposal ready to review",
  agreed: "Care agreed",
  active: "Care in progress",
  closed: "Closed",
  cancelled: "Cancelled",
}

/** The short badge on the tracker, naming the stage the request is at */
export const STAGE_BADGES: Record<CareRequestStatus, string> = {
  submitted: "Assessment requested",
  assessment_scheduled: "Assessment booked",
  assessment_completed: "Proposal in progress",
  proposal_ready: "Proposal ready",
  agreed: "Care agreed",
  active: "Care in progress",
  closed: "Closed",
  cancelled: "Cancelled",
}

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  for_review: "For review",
  accepted: "Accepted",
  change_requested: "Change requested",
}

export const FORMAT_LABELS: Record<AssessmentFormat, string> = {
  telephone: "Telephone assessment",
  video: "Video assessment",
  home_visit: "Home visit",
}

export const JOURNEY = [
  { title: "Request received", description: "Your needs and preferences have been shared." },
  { title: "Assessment", description: "Meet your coordinator to discuss support." },
  { title: "Care proposal", description: "Review the plan, schedule and costs." },
  { title: "Care begins", description: "Visits start after arrangements are agreed." },
] as const

/** Which journey stage is in progress; JOURNEY.length means every stage is complete. */
export function currentStage(status: CareRequestStatus) {
  switch (status) {
    case "submitted":
    case "assessment_scheduled":
      return 1
    case "assessment_completed":
    case "proposal_ready":
      return 2
    case "agreed":
      return 3
    case "active":
      return JOURNEY.length
    default:
      return 0
  }
}

export const isOpen = (request: CareRequest) => request.status !== "closed" && request.status !== "cancelled"

// ─── Response mapping ────────────────────────────────────────────────────────

type Raw = Record<string, unknown>
const asObject = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null)
const str = (source: Raw | null, ...keys: string[]) => {
  for (const key of keys) {
    const value = source?.[key]
    if (typeof value === "string" && value.trim()) return value
    if (typeof value === "number") return String(value)
  }
  return null
}
const num = (source: Raw | null, ...keys: string[]) => {
  for (const key of keys) {
    const value = source?.[key]
    if (typeof value === "number" && Number.isFinite(value)) return value
  }
  return null
}
const oneOf = <T extends string>(value: string | null, options: readonly T[]): T | null =>
  value && (options as readonly string[]).includes(value) ? (value as T) : null

const STATUSES: CareRequestStatus[] = ["submitted", "assessment_scheduled", "assessment_completed", "proposal_ready", "agreed", "active", "closed", "cancelled"]

function toAssessment(raw: unknown): CareAssessment | null {
  const source = asObject(raw)
  if (!source) return null
  return {
    coordinatorName: str(source, "coordinatorName", "coordinator") ?? str(asObject(source.coordinator), "displayName", "name"),
    startsAt: str(source, "startsAt", "scheduledStartsAt", "scheduledAt"),
    format: oneOf(str(source, "format", "mode"), ["telephone", "video", "home_visit"] as const),
    contactNumber: str(source, "contactNumber", "phoneNumber"),
  }
}

function toProposal(raw: unknown): CareProposal | null {
  const source = asObject(raw)
  if (!source) return null
  return {
    status: oneOf(str(source, "status"), ["for_review", "accepted", "change_requested"] as const) ?? "for_review",
    serviceName: str(source, "serviceName", "service"),
    visitsPerWeek: num(source, "visitsPerWeek"),
    hoursPerVisit: num(source, "hoursPerVisit"),
    hourlyRateMinor: num(source, "hourlyRateMinor"),
    weeklyTotalMinor: num(source, "weeklyTotalMinor"),
    currency: str(source, "currency") ?? "GBP",
    proposedStartDate: str(source, "proposedStartDate", "startDate"),
  }
}

export function toCareRequest(raw: unknown): CareRequest | null {
  const source = asObject(asObject(raw)?.careRequest) ?? asObject(raw)
  const id = str(source, "id", "careRequestId")
  if (!source || !id) return null
  return {
    id,
    reference: str(source, "reference", "referenceNumber") ?? id,
    status: oneOf(str(source, "status"), STATUSES) ?? "submitted",
    createdAt: str(source, "createdAt", "submittedAt"),
    recipient: str(source, "recipient") === "other" ? "other" : "self",
    recipientName: str(source, "recipientName"),
    supportType: str(source, "supportType"),
    preferredDays: str(source, "preferredDays"),
    preferredTime: str(source, "preferredTime"),
    assessment: toAssessment(source.assessment),
    proposal: toProposal(source.proposal),
    messageThreadId: str(source, "messageThreadId", "threadId"),
  }
}

export const toCareRequests = (data: unknown) =>
  unwrapList(data, ["careRequests"])
    .map(toCareRequest)
    .filter((request): request is CareRequest => request !== null)

// ─── Formatting ──────────────────────────────────────────────────────────────

export function formatMoney(minor: number | null, currency: string) {
  if (minor == null) return null
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(minor / 100)
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`
export const formatVisits = (count: number | null) => (count == null ? null : `${plural(count, "visit")} per week`)
export const formatHours = (hours: number | null) => (hours == null ? null : `${plural(hours, "hour")} per visit`)
