import { CreditCard, FileText, ShieldCheck, Star, Users, type LucideIcon } from "lucide-react"
import { ROUTES } from "./constants"

export interface FundingOption {
  title: string
  description: string
  /** The page that explains or sets up this way of paying */
  href: string
  /** Wording for a link to that page, e.g. from a booking */
  action: string
  /** How a sentence names it: "To use your membership, …" */
  phrase: string
  icon: LucideIcon
}

const MEMBERSHIP = `${ROUTES.PORTAL.PROFILE}/membership`

/**
 * The ways a patient can fund care. Payment and Cover lists them, and so does every booking that
 * offers a choice, so a route has the same name and leads to the same page wherever it appears.
 */
export const FUNDING_OPTIONS = {
  selfPay: {
    title: "Self-pay",
    description: "Review your fee before confirming",
    href: ROUTES.PORTAL.PAYMENT_METHODS,
    action: "Manage your saved cards",
    phrase: "self-pay",
    icon: CreditCard,
  },
  membership: {
    title: "Membership benefits",
    description: "Check what your plan includes",
    href: MEMBERSHIP,
    action: "Check your membership",
    phrase: "your membership",
    icon: Star,
  },
  employer: {
    title: "Employer benefits",
    description: "Check your employer's entitlement",
    href: `${MEMBERSHIP}/employer`,
    action: "Activate employer access",
    phrase: "employer benefits",
    icon: Users,
  },
  insurance: {
    title: "Use existing insurance",
    description: "Link your policy and request a cover check",
    href: ROUTES.PORTAL.INSURANCE_LINK,
    action: "Link your policy",
    phrase: "your insurance",
    icon: ShieldCheck,
  },
  payAndClaim: {
    title: "Pay and claim back",
    description: "Receipt support; reimbursement is not guaranteed",
    href: `${ROUTES.PORTAL.PAYMENT_AND_COVER}/pay-and-claim`,
    action: "How pay and claim back works",
    phrase: "pay and claim back",
    icon: FileText,
  },
} as const satisfies Record<string, FundingOption>
