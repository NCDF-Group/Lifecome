import { unwrapList } from "./utils"

// ─── Cover categories ("Explore your cover options") ─────────────────────────

export const INSURANCE_INTERESTS = [
  { value: "health_insurance", label: "Health insurance" },
  { value: "care_cover", label: "Care-related cover" },
  { value: "personal_protection", label: "Personal protection" },
] as const

export type InsuranceInterest = (typeof INSURANCE_INTERESTS)[number]["value"]

export const isInsuranceInterest = (value: string | null): value is InsuranceInterest =>
  INSURANCE_INTERESTS.some((option) => option.value === value)

export const interestLabel = (value: string) => INSURANCE_INTERESTS.find((option) => option.value === value)?.label ?? value

export interface CoverCategory {
  slug: string
  interest: InsuranceInterest
  title: string
  summary: string
  description: string
  /** What to check in the provider's product information */
  review: readonly string[]
}

export const COVER_CATEGORIES: readonly CoverCategory[] = [
  {
    slug: "health-insurance",
    interest: "health_insurance",
    title: "Health insurance",
    summary: "Explore cover for eligible healthcare needs",
    description: "Private cover that can help pay for eligible healthcare, such as consultations, tests and treatment.",
    review: ["Eligible services and limits", "Exclusions and waiting periods", "Excess and authorisation requirements"],
  },
  {
    slug: "care-related-cover",
    interest: "care_cover",
    title: "Care-related cover",
    summary: "Understand products relevant to care needs",
    description: "Cover that can help with the cost of care and support, now or in the future.",
    review: ["What care and support is included", "When cover starts and how long it lasts", "Assessments needed before you can claim"],
  },
  {
    slug: "personal-protection",
    interest: "personal_protection",
    title: "Personal protection",
    summary: "Explore support for life's uncertainties",
    description: "Cover that can support you or your family if illness or injury affects your income or plans.",
    review: ["The events and conditions covered", "How much is paid and for how long", "Exclusions and waiting periods"],
  },
]

export const findCoverCategory = (slug: string) => COVER_CATEGORIES.find((category) => category.slug === slug) ?? null

// ─── API (Lifecome-Backend src/modules/insurance) ────────────────────────────

/** Body of POST /insurance/enquiries */
export interface InsuranceEnquiryInput {
  interest: InsuranceInterest
  forWhom: "myself" | "someone_else"
  name: string
  email: string
  phone: string
  consentToShare: true
}

/** Body of POST /insurance/policies/link */
export interface LinkPolicyInput {
  providerName: string
  policyNumber: string
  policyHolderName: string
  /** YYYY-MM-DD */
  dateOfBirth?: string
  verificationConsent: true
}

export interface InsuranceEnquiry {
  id: string
  reference: string
  interest: string
  status: string
}

export type PolicyStatus = "verification_pending" | "verified" | "rejected" | "expired" | "unable_to_verify"

export interface InsurancePolicy {
  id: string
  providerName: string
  policyNumber: string
  policyHolderName: string
  status: PolicyStatus
  startDate: string | null
  renewalDate: string | null
  providerContactPhone: string | null
  providerContactEmail: string | null
  createdAt: string | null
}

export interface InsuranceProvider {
  id: string
  name: string
}

export const POLICY_STATUS_LABELS: Record<PolicyStatus, string> = {
  verification_pending: "Awaiting verification",
  verified: "Verified",
  rejected: "Couldn't be verified",
  expired: "Expired",
  unable_to_verify: "Couldn't be verified",
}

/** Claims guidance from the API; LifeCome isn't an insurer, so this points patients to their provider */
export interface ClaimsSupport {
  notice: string | null
  providers: string[]
  assistance: string | null
}

type Raw = Record<string, unknown>
const asObject = (value: unknown): Raw | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null)

export function toClaimsSupport(raw: unknown): ClaimsSupport {
  const source = asObject(raw)
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : null)
  return {
    notice: text(source?.notice),
    providers: Array.isArray(source?.providers)
      ? source.providers.map((item) => text(asObject(item)?.provider)).filter((name): name is string => name !== null)
      : [],
    assistance: text(asObject(source?.generalAssistance)?.message),
  }
}
const str = (source: Raw | null, key: string) => {
  const value = source?.[key]
  return typeof value === "string" && value.trim() ? value : null
}
const POLICY_STATUSES: PolicyStatus[] = ["verification_pending", "verified", "rejected", "expired", "unable_to_verify"]

export function toInsurancePolicy(raw: unknown): InsurancePolicy | null {
  const source = asObject(raw)
  const id = str(source, "id")
  if (!source || !id) return null
  const status = str(source, "verificationStatus")
  return {
    id,
    providerName: str(source, "providerName") ?? "Your insurer",
    policyNumber: str(source, "policyNumber") ?? "",
    policyHolderName: str(source, "policyHolderName") ?? "",
    status: POLICY_STATUSES.includes(status as PolicyStatus) ? (status as PolicyStatus) : "verification_pending",
    startDate: str(source, "startDate"),
    renewalDate: str(source, "renewalDate"),
    providerContactPhone: str(source, "providerContactPhone"),
    providerContactEmail: str(source, "providerContactEmail"),
    createdAt: str(source, "createdAt"),
  }
}

export const toInsurancePolicies = (data: unknown) =>
  unwrapList(data)
    .map(toInsurancePolicy)
    .filter((policy): policy is InsurancePolicy => policy !== null)

export function toInsuranceEnquiry(raw: unknown): InsuranceEnquiry | null {
  const source = asObject(raw)
  const id = str(source, "id")
  if (!source || !id) return null
  return {
    id,
    reference: str(source, "reference") ?? id,
    interest: str(source, "interest") ?? "",
    status: str(source, "status") ?? "submitted",
  }
}

export const toInsuranceProviders = (data: unknown): InsuranceProvider[] =>
  unwrapList(data)
    .map(asObject)
    .map((source) => ({ id: str(source, "id") ?? "", name: str(source, "name") ?? "" }))
    .filter((provider) => provider.id && provider.name)

// ─── Formatting ──────────────────────────────────────────────────────────────

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" })
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" })

/** "1 Jan – 31 Dec 2026", once the insurer has confirmed the dates */
export function formatPolicyPeriod(policy: Pick<InsurancePolicy, "startDate" | "renewalDate">) {
  if (!policy.startDate || !policy.renewalDate) return null
  const start = new Date(policy.startDate)
  const end = new Date(policy.renewalDate)
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear()
  return `${(sameYear ? dayMonth : shortDate).format(start)} – ${shortDate.format(end)}`
}
