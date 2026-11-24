"use client"

import React, { useId, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Info, ShieldCheck } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { FIELD, FIELD_LABEL, SelectField } from "@/components/portal/booking/shared"
import { Notice } from "@/components/portal/messages/shared"
import { EmptyState, ErrorState, LoadingCards, PageContainer, PageHeader } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { ROUTES } from "@/lib/constants"
import { POLICY_STATUS_LABELS, type InsurancePolicy } from "@/lib/insurance"
import { cn } from "@/lib/utils"
import { insuranceService } from "@/services/insurance.service"
import { messagingService } from "@/services/messaging.service"
import { INSURANCE_SUPPORT_HREF } from "./InsuranceHome"

const fetchPolicies = () => insuranceService.getMyPolicies()

const SERVICES = [
  "Online GP appointment",
  "Clinic GP appointment",
  "Menopause care",
  "Professional care",
  "Wellbeing session",
  "Tests and health checks",
  "Sexual Health Check",
]
const DETAILS_MAX_LENGTH = 1000

const policyLabel = (policy: InsurancePolicy) =>
  `${policy.providerName} · ${policy.policyNumber} (${POLICY_STATUS_LABELS[policy.status]})`

// ─── Check service cover ─────────────────────────────────────────────────────

/**
 * Sends a cover check to the insurance support team, who confirm it with the insurer. LifeCome
 * isn't the insurer, so the answer comes back as a reply in Messages rather than on this page.
 */
export function CheckCover() {
  const policies = useResource("mine", fetchPolicies, "We couldn't load your policies.")

  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader title="Check your service cover" description="Ask us to check a service with your insurer before you book." />
      {policies.isLoading && <LoadingCards count={2} label="Loading your policies" />}
      {policies.error && <ErrorState message={policies.error} onRetry={policies.reload} />}
      {policies.data && policies.data.length === 0 && (
        <EmptyState
          icon={ShieldCheck}
          title="Link a policy first"
          description="Add your insurance policy to your account, then you can ask us to check a service against it."
          action={
            <Link href={ROUTES.PORTAL.INSURANCE_LINK} className={actionButtonClass("primary", "justify-center px-5")}>
              Link a policy
            </Link>
          }
        />
      )}
      {policies.data && policies.data.length > 0 && <CoverCheckForm policies={policies.data} />}
    </PageContainer>
  )
}

function CoverCheckForm({ policies }: { policies: InsurancePolicy[] }) {
  const router = useRouter()
  const requested = useSearchParams().get("policy")
  const [policyId, setPolicyId] = useState(policies.some((policy) => policy.id === requested) ? requested! : policies[0].id)
  const [service, setService] = useState(SERVICES[0])
  const [details, setDetails] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const detailsId = useId()

  const policy = policies.find((item) => item.id === policyId) ?? policies[0]

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSendError(null)
    setIsSending(true)
    try {
      const note = details.trim()
      const threadId = await messagingService.createThread({
        serviceCategory: "insurance",
        topic: "insurance_query",
        body: [`Cover check: ${service}`, "", `Policy: ${policy.providerName} ${policy.policyNumber}`, `Service: ${service}`, ...(note ? ["", note] : [])].join("\n"),
      })
      router.push(threadId ? `${ROUTES.PORTAL.MESSAGES}/${encodeURIComponent(threadId)}` : ROUTES.PORTAL.MESSAGES)
    } catch (cause) {
      setSendError(getApiErrorMessage(cause, "We couldn't send your cover check. Please try again."))
      setIsSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <SelectField
        id="cover-policy"
        label="Policy"
        value={policy.id}
        options={policies.map((item) => ({ value: item.id, label: policyLabel(item) }))}
        onChange={setPolicyId}
      />
      <SelectField id="cover-service" label="Service" value={service} options={SERVICES.map((name) => ({ value: name, label: name }))} onChange={setService} />
      <div>
        <label htmlFor={detailsId} className={FIELD_LABEL}>
          Anything we should know? <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id={detailsId}
          rows={4}
          maxLength={DETAILS_MAX_LENGTH}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="For example, when you'd like to book, or a referral you already have"
          className={cn(FIELD, "py-3 resize-y")}
        />
      </div>

      {policy.status !== "verified" && (
        <Notice icon={Info}>
          This policy is {POLICY_STATUS_LABELS[policy.status].toLowerCase()}. We can still ask, but your insurer may need to verify it before confirming cover.
        </Notice>
      )}
      <Notice icon={ShieldCheck}>
        Final cover is confirmed by your insurer. We&rsquo;ll reply in Messages with what they tell us, including any authorisation you need before booking.
      </Notice>

      {sendError && (
        <p role="alert" className="text-sm text-red-600">
          {sendError}
        </p>
      )}
      <button type="submit" disabled={isSending} className={actionButtonClass("primary", "justify-center")}>
        {isSending ? "Sending…" : "Request cover check"}
      </button>
    </form>
  )
}

// ─── Pay and claim back ──────────────────────────────────────────────────────

const CLAIM_STEPS = [
  "Check your plan's eligibility, limits and exclusions first",
  "Obtain authorisation if your provider requires it",
  "Pay the agreed service fee",
  "Request an itemised receipt and submit it to your provider",
]

export function PayAndClaim() {
  return (
    <PageContainer narrow className="space-y-6">
      <PageHeader title="Pay and claim back" description="You pay for the service and submit a claim to your provider." />

      <ol className="space-y-3" aria-label="How pay and claim back works">
        {CLAIM_STEPS.map((step, index) => (
          <li key={step} className="flex items-start gap-3 text-sm sm:text-[15px] text-slate-600">
            <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" aria-hidden strokeWidth={2.5} />
            <span>
              <span className="sr-only">Step {index + 1}: </span>
              {step}
            </span>
          </li>
        ))}
      </ol>

      <Notice icon={Info}>
        Your insurer or cash-plan provider decides whether to reimburse you. LifeCome Health cannot guarantee payment.
      </Notice>

      <div className="space-y-3">
        {/* Stripe's receipts for paid orders are on each order */}
        <Link href={ROUTES.PORTAL.SHOP_ORDERS} className={actionButtonClass("primary", "justify-center")}>
          View your receipts
        </Link>
        <Link
          href={`${INSURANCE_SUPPORT_HREF}&subject=${encodeURIComponent("Reimbursement enquiry")}`}
          className={actionButtonClass("outline", "justify-center border-blue-200")}
        >
          Ask about reimbursement
        </Link>
      </div>
    </PageContainer>
  )
}
