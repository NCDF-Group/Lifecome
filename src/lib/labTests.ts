import { UK_TIME_ZONE } from "./appointments"
import { ROUTES } from "./constants"
import { unwrapList } from "./utils"

// Tests and health checks (Lifecome-Backend src/modules/lab-tests)

export type CheckType = "general_health" | "diabetes_cholesterol" | "sexual_health" | "blood_urine" | "heart_breathing"

export const CHECK_NAMES: Record<CheckType, string> = {
  general_health: "General Health Check",
  diabetes_cholesterol: "Diabetes & Cholesterol",
  sexual_health: "Sexual Health Check",
  blood_urine: "Blood & Urine Tests",
  heart_breathing: "Heart & Breathing",
}

export type TestStatus =
  | "appointment_arranged"
  | "sample_collected"
  | "laboratory_processing"
  | "clinical_review"
  | "results_available"
  | "repeat_sample_needed"
  | "cancelled"

export const STATUS_LABELS: Record<TestStatus, string> = {
  appointment_arranged: "Awaiting sample",
  sample_collected: "Sample collected",
  laboratory_processing: "At the laboratory",
  clinical_review: "In clinical review",
  results_available: "Results available",
  repeat_sample_needed: "Repeat sample needed",
  cancelled: "Cancelled",
}

export const TEST_STAGES = [
  { title: "Appointment arranged", description: "Prepare using the instructions for your agreed tests" },
  { title: "Sample collected", description: "Collection and sample identity checked" },
  { title: "Laboratory processing", description: "Timing depends on the test and laboratory" },
  { title: "Clinical review", description: "A clinician reviews the findings" },
  { title: "Results available", description: "Secure notification and follow-up plan" },
] as const

/** The stage in progress; TEST_STAGES.length means every stage is complete */
export function currentStage(status: TestStatus) {
  switch (status) {
    case "appointment_arranged":
    case "repeat_sample_needed":
      return 0
    case "sample_collected":
      return 1
    case "laboratory_processing":
      return 2
    case "clinical_review":
      return 3
    case "results_available":
      return TEST_STAGES.length
    default:
      return -1
  }
}

export interface TestResult {
  findings: string
  interpretation: string
  nextStep: string
  followUpRequired: boolean
  reviewerName: string | null
  reviewedAt: string | null
}

/** Stripe payment state for a self-pay check, as the shop reports it */
export type TestPaymentStatus = "pending" | "paid" | "expired" | "refunded" | "partially_refunded" | "unpaid"

export interface TestOrder {
  id: string
  reference: string
  checkType: CheckType
  status: TestStatus
  appointmentAt: string | null
  /** Where the sample is collected, once the clinic is assigned */
  location: string | null
  fundingRoute: FundingRoute | null
  paymentStatus: TestPaymentStatus | null
  /** What the patient paid, in pence */
  totalPence: number | null
  delayNote: string | null
  resultsAvailableAt: string | null
  createdAt: string | null
  result: TestResult | null
}

export const checkName = (order: Pick<TestOrder, "checkType">) => CHECK_NAMES[order.checkType] ?? "Health check"
export const isOpen = (order: TestOrder) => order.status !== "cancelled" && order.status !== "results_available"

/** The self-pay fee and inclusions for one check, shown before the patient pays */
export interface TestQuote {
  checkType: CheckType
  pricePence: number
  includes: string[]
  location: string | null
}

/** What the patient sends to book and pay for a self-pay check */
export interface CreateTestOrderInput {
  checkType: CheckType
  appointmentAt: string
  fundingRoute: "self_pay"
  hasSymptoms: boolean
  notes?: string
  notificationPreference: string
  callbackPreference: string
  /** The branch the patient chose; the team confirms the location when it's left out */
  clinicId?: string
  acceptTerms: true
}

// ─── Paths ───────────────────────────────────────────────────────────────────

export const testPath = (id: string, page?: "confirmed" | "prepare" | "delayed" | "results" | "results/discuss" | "results/discuss/sent") =>
  `${ROUTES.PORTAL.MY_TESTS}/${encodeURIComponent(id)}${page ? `/${page}` : ""}`

/** Each check's overview page */
export const CHECK_PATHS: Record<CheckType, string> = {
  general_health: ROUTES.PORTAL.GENERAL_HEALTH_CHECK,
  diabetes_cholesterol: ROUTES.PORTAL.DIABETES_CHOLESTEROL_CHECK,
  sexual_health: ROUTES.PORTAL.SEXUAL_HEALTH_CHECK,
  blood_urine: ROUTES.PORTAL.BLOOD_URINE_TESTS,
  heart_breathing: ROUTES.PORTAL.HEART_BREATHING_CHECK,
}

/** Each check's booking steps; the review step is the last */
export const BOOKING_PATHS = Object.fromEntries(
  (Object.keys(CHECK_PATHS) as CheckType[]).map((check) => [check, `${CHECK_PATHS[check]}/book`])
) as Record<CheckType, string>

/** The tab-storage key that holds a check's booking answers until it's paid for */
export const bookingStorageKey = (check: CheckType) => `lifecome_test_booking_${check}`

// ─── Preparation ─────────────────────────────────────────────────────────────

export const PREPARATION_STEPS = [
  "Follow the instructions supplied for your specific test",
  "Do not fast or stop medicines unless instructed by your clinician",
  "Bring your appointment details and photo identification",
  "Tell the team if your symptoms or circumstances change",
] as const

export const CHECK_PREPARATION: Partial<Record<CheckType, { title: string; text: string }>> = {
  general_health: {
    title: "Your health check",
    text: "Your clinician may take your blood pressure and body measurements and, where agreed, a blood or urine sample. The team will tell you beforehand if anything else is needed.",
  },
  diabetes_cholesterol: {
    title: "Glucose and cholesterol tests",
    text: "Some glucose and lipid tests need you to fast beforehand and others don't. Only fast if your clinician tells you to, and keep taking your medicines unless advised otherwise.",
  },
  blood_urine: {
    title: "Blood and urine samples",
    text: "Your clinician will confirm which samples are needed and how to give them. Bring a list of your current medicines and any test request you already have.",
  },
  heart_breathing: {
    title: "Heart and breathing checks",
    text: "Wear clothing that lets you uncover your chest and arms easily, and bring any inhalers or heart medicines you use. If you have chest pain or severe breathlessness, get urgent help instead.",
  },
  sexual_health: {
    title: "Sexual health samples",
    text: "Sample type and collection sites depend on your assessment. The team will explain timing, collection and whether repeat testing may be needed.",
  },
}

/** A UK wall-clock date ("2026-11-16") and time ("10:30") as an ISO instant, allowing for British Summer Time */
export function ukLocalToIso(dayKey: string, time: string) {
  const asUtc = new Date(`${dayKey}T${time}:00Z`)
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: UK_TIME_ZONE,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(asUtc)
      .map((part) => [part.type, part.value])
  )
  const londonWall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute)
  return new Date(asUtc.getTime() - (londonWall - asUtc.getTime())).toISOString()
}

/** How the patient might fund a check (step 4 of booking) */
export const FUNDING_ROUTES = [
  { value: "self_pay", title: "Self-pay", description: "Full fee agreed before you book" },
  { value: "membership", title: "Membership benefit check", description: "Tests are not automatically included" },
  { value: "employer", title: "Employer benefit check", description: "Service-specific eligibility required" },
  { value: "insurance_authorisation", title: "Insurance authorisation check", description: "Provider recognition and approval required" },
  { value: "pay_then_claim", title: "Pay then claim", description: "You pay; reimbursement depends on your plan" },
] as const
export type FundingRoute = (typeof FUNDING_ROUTES)[number]["value"]

// ─── Response mapping ────────────────────────────────────────────────────────

type Raw = Record<string, unknown>
const asObject = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null)
const str = (source: Raw | null, key: string) => {
  const value = source?.[key]
  return typeof value === "string" && value.trim() ? value : null
}
const num = (source: Raw | null, key: string) => {
  const value = source?.[key]
  return typeof value === "number" && Number.isFinite(value) ? value : null
}
const CHECKS = Object.keys(CHECK_NAMES) as CheckType[]
const STATUSES = Object.keys(STATUS_LABELS) as TestStatus[]
const PAYMENT_STATUSES: TestPaymentStatus[] = ["pending", "paid", "expired", "refunded", "partially_refunded", "unpaid"]
const FUNDING_VALUES = FUNDING_ROUTES.map((route) => route.value) as readonly string[]

export function toTestQuote(raw: unknown): TestQuote | null {
  const source = asObject(raw)
  const checkType = str(source, "checkType") as CheckType | null
  const pricePence = num(source, "pricePence")
  // Without a confirmed price there's nothing the patient can safely pay
  if (!source || !checkType || !CHECKS.includes(checkType) || pricePence === null || pricePence <= 0) return null
  return {
    checkType,
    pricePence,
    includes: Array.isArray(source.includes) ? source.includes.filter((item): item is string => typeof item === "string" && item.trim() !== "") : [],
    location: str(source, "location"),
  }
}

export function toTestOrder(raw: unknown): TestOrder | null {
  const source = asObject(raw)
  const id = str(source, "id")
  const checkType = str(source, "checkType") as CheckType | null
  if (!source || !id || !checkType || !CHECKS.includes(checkType)) return null
  const status = str(source, "status") as TestStatus | null
  const result = asObject(source.result)
  const paymentStatus = str(source, "paymentStatus") as TestPaymentStatus | null
  const fundingRoute = str(source, "fundingRoute")
  return {
    id,
    reference: str(source, "reference") ?? id,
    checkType,
    status: status && STATUSES.includes(status) ? status : "appointment_arranged",
    appointmentAt: str(source, "appointmentAt"),
    location: str(source, "location"),
    fundingRoute: fundingRoute && FUNDING_VALUES.includes(fundingRoute) ? (fundingRoute as FundingRoute) : null,
    paymentStatus: paymentStatus && PAYMENT_STATUSES.includes(paymentStatus) ? paymentStatus : null,
    totalPence: num(source, "totalPence"),
    delayNote: str(source, "delayNote"),
    resultsAvailableAt: str(source, "resultsAvailableAt"),
    createdAt: str(source, "createdAt"),
    result: result
      ? {
          findings: str(result, "findings") ?? "",
          interpretation: str(result, "interpretation") ?? "",
          nextStep: str(result, "nextStep") ?? "",
          followUpRequired: result.followUpRequired === true,
          reviewerName: str(result, "reviewerName"),
          reviewedAt: str(result, "reviewedAt"),
        }
      : null,
  }
}

export const toTestOrders = (data: unknown) =>
  unwrapList(data)
    .map(toTestOrder)
    .filter((order): order is TestOrder => order !== null)
