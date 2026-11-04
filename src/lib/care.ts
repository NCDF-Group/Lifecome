import { unwrapList } from "./utils"

// ─── Care request form options ───────────────────────────────────────────────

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

export const startLabel = (value: string | null) => labelFrom(START_WINDOWS, value)

// ─── Care API (Lifecome-Backend src/modules/care) ────────────────────────────

/** Body of POST /care/assessment-requests (CareAssessmentRequestSchema in the backend) */
export interface CareAssessmentRequestInput {
  forWhom: "myself" | "someone_else"
  recipientName?: string
  authorityEstablished: boolean
  postcode: string
  supportRequested: string[]
  preferredContactMethod: "phone" | "email" | "in_app"
  preferredContactTimes?: string
  accessibilityNeeds?: string
  additionalNotes?: string
  preferredDays?: PreferredDays
  preferredTime?: PreferredTime
  startWindow?: StartWindow
  contactNumber?: string
  contactConsent: boolean
}

/** Field limits from the backend schema */
export const CARE_LIMITS = { recipientName: 200, accessibilityNeeds: 1000, additionalNotes: 2000 } as const

export type AssessmentFormat = "telephone" | "video" | "home_visit"

export const FORMAT_LABELS: Record<AssessmentFormat, string> = {
  telephone: "Telephone assessment",
  video: "Video assessment",
  home_visit: "Home visit",
}

export type CareRequestStatus = "submitted" | "under_review" | "assessment_scheduled" | "completed" | "cancelled"
export type ArrangementStatus = "active" | "review_pending" | "paused" | "completed" | "cancelled"

/** An agreed or proposed support plan ("My care arrangements") */
export interface CareArrangement {
  id: string
  requestId: string | null
  planReference: string
  provider: string | null
  serviceType: string | null
  schedule: string | null
  charges: string | null
  fundingBasis: string | null
  careTeamContact: string | null
  visitsPerWeek: number | null
  visitDurationMinutes: number | null
  hourlyRatePence: number | null
  weeklyTotalPence: number | null
  /** Weekdays visits happen, e.g. ["monday", "wednesday", "friday"] */
  visitDays: string[]
  /** UK time visits start, e.g. "09:00" */
  visitStartTime: string | null
  status: ArrangementStatus
  startDate: string | null
  reviewDate: string | null
  acceptedAt: string | null
  createdAt: string | null
}

export interface CareRequest {
  id: string
  reference: string
  status: CareRequestStatus
  createdAt: string | null
  recipient: "self" | "other"
  recipientName: string | null
  supportRequested: string[]
  /** Only set once the assessment is confirmed */
  scheduledAssessmentAt: string | null
  coordinatorName: string | null
  assessmentFormat: AssessmentFormat | null
  /** The number the patient gave for the coordinator to call */
  contactNumber: string | null
  /** The access or communication preferences the patient gave ("What matters to you") */
  accessibilityNeeds: string | null
  responsibleTeam: string | null
  nextAction: string | null
  contactRoute: string | null
  /** The support plan that came from this request, once the coordinator has drawn one up */
  arrangement: CareArrangement | null
}

// ─── Status ──────────────────────────────────────────────────────────────────

export const STATUS_LABELS: Record<CareRequestStatus, string> = {
  submitted: "Awaiting coordinator review",
  under_review: "Being reviewed",
  assessment_scheduled: "Assessment booked",
  completed: "Assessment completed",
  cancelled: "Cancelled",
}

export const ARRANGEMENT_STATUS_LABELS: Record<ArrangementStatus, string> = {
  review_pending: "For review",
  active: "Active",
  paused: "Paused",
  completed: "Ended",
  cancelled: "Cancelled",
}

export const JOURNEY = [
  { title: "Request received", description: "Your needs and preferences have been shared." },
  { title: "Assessment", description: "Meet your coordinator to discuss support." },
  { title: "Care proposal", description: "Review the plan, schedule and costs." },
  { title: "Care begins", description: "Visits start after arrangements are agreed." },
] as const

export const isOpen = (request: CareRequest) => request.status !== "cancelled"

/** Which journey stage is in progress; JOURNEY.length means every stage is complete. */
export function currentStage(request: CareRequest) {
  if (request.status !== "completed") return 1
  const arrangement = request.arrangement
  if (!arrangement || arrangement.status === "review_pending" || arrangement.status === "cancelled") return 2
  return JOURNEY.length
}

/** The short badge on the tracker, naming where the request has got to */
export function stageBadge(request: CareRequest) {
  if (request.status === "cancelled") return "Cancelled"
  if (request.status === "completed") {
    switch (request.arrangement?.status) {
      case "review_pending":
        return "Proposal ready"
      case "active":
        return "Care in progress"
      case "paused":
        return "Care paused"
      case "completed":
        return "Care ended"
      default:
        return "Proposal in progress"
    }
  }
  if (request.status === "assessment_scheduled") return "Assessment booked"
  if (request.status === "under_review") return "Under review"
  return "Assessment requested"
}

// ─── Response mapping ────────────────────────────────────────────────────────

type Raw = Record<string, unknown>
const asObject = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null)
const str = (source: Raw | null, ...keys: string[]) => {
  for (const key of keys) {
    const value = source?.[key]
    if (typeof value === "string" && value.trim()) return value
  }
  return null
}
const num = (source: Raw | null, key: string) => {
  const value = source?.[key]
  return typeof value === "number" && Number.isFinite(value) ? value : null
}
const strings = (source: Raw | null, key: string) => {
  const value = source?.[key]
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []
}
const oneOf = <T extends string>(value: string | null, options: readonly T[]): T | null =>
  value && (options as readonly string[]).includes(value) ? (value as T) : null

const REQUEST_STATUSES = ["submitted", "under_review", "assessment_scheduled", "completed", "cancelled"] as const
const ARRANGEMENT_STATUSES = ["active", "review_pending", "paused", "completed", "cancelled"] as const

export function toCareArrangement(raw: unknown): CareArrangement | null {
  const source = asObject(raw)
  const id = str(source, "id")
  if (!source || !id) return null
  return {
    id,
    requestId: str(source, "requestId"),
    planReference: str(source, "planReference") ?? id,
    provider: str(source, "namedProvider"),
    serviceType: str(source, "serviceType"),
    schedule: str(source, "scheduleDescription"),
    charges: str(source, "chargesDescription"),
    fundingBasis: str(source, "fundingBasis"),
    careTeamContact: str(source, "careTeamContact"),
    visitsPerWeek: num(source, "visitsPerWeek"),
    visitDurationMinutes: num(source, "visitDurationMinutes"),
    hourlyRatePence: num(source, "hourlyRatePence"),
    weeklyTotalPence: num(source, "weeklyTotalPence"),
    visitDays: strings(source, "visitDays"),
    visitStartTime: str(source, "visitStartTime"),
    status: oneOf(str(source, "status"), ARRANGEMENT_STATUSES) ?? "active",
    startDate: str(source, "startDate"),
    reviewDate: str(source, "reviewDate"),
    acceptedAt: str(source, "acceptedAt"),
    createdAt: str(source, "createdAt"),
  }
}

export function toCareRequest(raw: unknown): CareRequest | null {
  const source = asObject(raw)
  const id = str(source, "id")
  if (!source || !id) return null
  const status = oneOf(str(source, "status"), REQUEST_STATUSES) ?? "submitted"
  const support = Array.isArray(source.supportRequested) ? source.supportRequested : []
  return {
    id,
    reference: str(source, "reference") ?? id,
    status,
    createdAt: str(source, "createdAt"),
    recipient: str(source, "forWhom") === "someone_else" ? "other" : "self",
    recipientName: str(source, "recipientName"),
    supportRequested: support.filter((item): item is string => typeof item === "string"),
    // The list endpoint returns any provisional time too; only a confirmed one is shown
    scheduledAssessmentAt:
      status === "assessment_scheduled" || status === "completed" ? str(source, "scheduledAssessmentAt") : null,
    coordinatorName: str(source, "coordinatorName"),
    assessmentFormat: oneOf(str(source, "assessmentFormat"), ["telephone", "video", "home_visit"] as const),
    contactNumber: str(source, "contactNumber"),
    accessibilityNeeds: str(source, "accessibilityNeeds"),
    responsibleTeam: str(source, "responsibleTeam"),
    nextAction: str(source, "nextAction"),
    contactRoute: str(source, "contactRoute"),
    arrangement: null,
  }
}

const listOf = <T,>(data: unknown, map: (raw: unknown) => T | null) =>
  unwrapList(data).map(map).filter((item): item is T => item !== null)

const newestFirst = <T extends { createdAt: string | null }>(items: T[]) =>
  [...items].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))

/** Pairs each request with the support plan drawn up from it. */
export function withArrangements(requestsData: unknown, arrangementsData: unknown): CareRequest[] {
  const arrangements = newestFirst(listOf(arrangementsData, toCareArrangement))
  return newestFirst(listOf(requestsData, toCareRequest)).map((request) => ({
    ...request,
    arrangement: arrangements.find((arrangement) => arrangement.requestId === request.id) ?? null,
  }))
}

// ─── Formatting ──────────────────────────────────────────────────────────────

export const formatPounds = (pence: number | null) =>
  pence == null ? null : new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100)

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`

/** "3 visits per week" */
export const formatVisits = (count: number | null) => (count == null ? null : `${plural(count, "visit")} per week`)

/** "2 hours per visit", "1 hour 30 minutes per visit" */
export function formatVisitLength(minutes: number | null) {
  if (minutes == null) return null
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const parts = [hours ? plural(hours, "hour") : "", rest ? plural(rest, "minute") : ""].filter(Boolean)
  return `${parts.join(" ")} per visit`
}

// ─── Care services ("Support for everyday life") ─────────────────────────────

export interface CareServiceInfo {
  slug: string
  /** The support type it starts a care request with */
  supportType: SupportType
  title: string
  summary: string
  description: string
  steps: readonly string[]
  /** "Request personal care" */
  requestLabel: string
}

export const CARE_SERVICES: readonly CareServiceInfo[] = [
  {
    slug: "personal-care",
    supportType: "personal_care",
    title: "Personal care",
    summary: "Support with daily personal routines",
    description: "Support with daily personal routines, delivered with dignity and respect.",
    steps: ["Discuss your preferences and routines", "Agree the right level of support", "Review the plan with your coordinator"],
    requestLabel: "Request personal care",
  },
  {
    slug: "help-at-home",
    supportType: "help_at_home",
    title: "Help at home",
    summary: "Practical support in the home",
    description: "Practical support to help everyday life feel more manageable.",
    steps: ["Discuss tasks and routines", "Agree a schedule around your needs", "Record preferences in your care plan"],
    requestLabel: "Request help at home",
  },
  {
    slug: "companionship",
    supportType: "companionship",
    title: "Companionship",
    summary: "Social connection and everyday company",
    description: "Time, conversation and support for the everyday activities that matter to you.",
    steps: ["Discuss interests and preferences", "Plan suitable activities together", "Agree visit times and continuity"],
    requestLabel: "Request companionship",
  },
  {
    slug: "respite-support",
    supportType: "respite",
    title: "Respite support",
    summary: "Planned support for family carers",
    description: "Planned support while a family carer takes time away from their usual caring role.",
    steps: ["Understand existing care arrangements", "Agree the period and type of support", "Plan a clear handover"],
    requestLabel: "Request respite support",
  },
]

export const findCareService = (slug: string) => CARE_SERVICES.find((service) => service.slug === slug) ?? null

export const isSupportType = (value: string | null): value is SupportType =>
  SUPPORT_TYPES.some((option) => option.value === value)

// ─── Care plan, visits and team ──────────────────────────────────────────────

export type CareVisitStatus = "scheduled" | "in_progress" | "completed" | "cancelled" | "missed"

export interface CareVisit {
  id: string
  arrangementId: string | null
  careWorkerName: string | null
  serviceType: string | null
  startsAt: string
  durationMinutes: number
  status: CareVisitStatus
  notes: string | null
}

const VISIT_STATUSES = ["scheduled", "in_progress", "completed", "cancelled", "missed"] as const

export function toCareVisit(raw: unknown): CareVisit | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const startsAt = str(source, "scheduledStartsAt")
  if (!source || !id || !startsAt) return null
  return {
    id,
    arrangementId: str(source, "arrangementId"),
    careWorkerName: str(source, "careWorkerName"),
    serviceType: str(source, "serviceType"),
    startsAt,
    durationMinutes: num(source, "durationMinutes") ?? 60,
    status: oneOf(str(source, "status"), VISIT_STATUSES) ?? "scheduled",
    notes: str(source, "notes"),
  }
}

export const toCareVisits = (data: unknown) => listOf(data, toCareVisit)

/** Arrangements that make up a current care plan; a proposal still for review is not a plan yet */
export const isCurrentPlan = (arrangement: CareArrangement | null) =>
  arrangement?.status === "active" || arrangement?.status === "paused"

const WEEKDAY_LABELS: Record<string, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
}

/** ["monday", "wednesday", "friday"] → "Monday, Wednesday and Friday" */
export function formatVisitDays(days: string[]) {
  const labels = days.map((day) => WEEKDAY_LABELS[day]).filter(Boolean)
  if (labels.length === 0) return null
  if (labels.length === 7) return "Every day"
  return labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`
}

const pad = (value: number) => String(value).padStart(2, "0")

/** "09:00" for 120 minutes → "09:00–11:00" */
export function formatPlanTime(start: string | null, minutes: number | null) {
  const match = start?.match(/^(\d{2}):(\d{2})$/)
  if (!match) return null
  if (minutes == null) return start
  const end = (Number(match[1]) * 60 + Number(match[2]) + minutes) % (24 * 60)
  return `${start}–${pad(Math.floor(end / 60))}:${pad(end % 60)}`
}

const ukTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })
const ukVisitDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" })

/** "Monday 26 October" */
export const formatVisitDay = (iso: string) => ukVisitDay.format(new Date(iso))

/** "09:00–11:00", in UK time */
export function formatVisitTimes(visit: Pick<CareVisit, "startsAt" | "durationMinutes">) {
  const start = new Date(visit.startsAt)
  const end = new Date(start.getTime() + visit.durationMinutes * 60_000)
  return `${ukTime.format(start)}–${ukTime.format(end)}`
}

/** "Taylor Brooks" → "TB" */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "").slice(0, 2)).toUpperCase()
}
