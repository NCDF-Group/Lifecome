"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, FileText, MessageSquareText, ShieldCheck } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { CheckboxField, FIELD, FIELD_LABEL, SelectField } from "@/components/portal/booking/shared"
import { PRIMARY_BUTTON } from "@/components/portal/styles"
import { EmptyState, ErrorState, LoadingCards, PageContainer, PageHeader } from "@/components/portal/ui"
import { useAuth } from "@/context/AuthContext"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { POLICY_STATUS_LABELS, formatPolicyPeriod, type InsurancePolicy } from "@/lib/insurance"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { insuranceService } from "@/services/insurance.service"
import { ServiceRow } from "../shared"
import { INSURANCE_SUPPORT_HREF } from "./InsuranceHome"
import { CARD_GRID } from "@/components/portal/styles"

const INVALID = "border-red-400 focus:border-red-500 focus:ring-red-100"
const OTHER_PROVIDER = "other"
const policyHref = (id: string) => `${ROUTES.PORTAL.INSURANCE_POLICIES}/${encodeURIComponent(id)}`
const checkCoverHref = (id: string) => `${ROUTES.PORTAL.INSURANCE_CHECK_COVER}?policy=${encodeURIComponent(id)}`

const fetchProviders = () => insuranceService.getProviders()
const fetchPolicies = () => insuranceService.getMyPolicies()
const fetchPolicy = (id: string) => insuranceService.getPolicy(id)

function policyRows(policy: InsurancePolicy) {
  const period = formatPolicyPeriod(policy)
  return [
    { label: "Provider", value: policy.providerName },
    { label: "Policyholder", value: policy.policyHolderName },
    { label: "Policy reference", value: policy.policyNumber },
    { label: "Status", value: POLICY_STATUS_LABELS[policy.status] },
    ...(period ? [{ label: "Period", value: period }] : []),
  ]
}

function FieldError({ id, message }: { id: string; message: string | null | undefined }) {
  if (!message) return null
  return (
    <p id={`${id}-error`} className="mb-2 text-sm font-medium text-red-600">
      {message}
    </p>
  )
}

// ─── Link your policy ────────────────────────────────────────────────────────

const today = () => new Date().toISOString().slice(0, 10)

export function LinkPolicy() {
  const router = useRouter()
  const { user } = useAuth()
  const providers = useResource("providers", fetchProviders, "We couldn't load the list of insurers.")
  const [provider, setProvider] = useState("")
  const [otherProvider, setOtherProvider] = useState("")
  const [holder, setHolder] = useState<string | null>(null)
  const [reference, setReference] = useState("")
  const [dateOfBirth, setDateOfBirth] = useState("")
  const [consent, setConsent] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const holderName = holder ?? (user?.name && !user.name.includes("@") ? user.name : "")
  const providerName = provider === OTHER_PROVIDER ? otherProvider.trim() : provider
  const errors: Record<string, string | null> = {
    "policy-provider": provider ? null : "Choose your insurer",
    "policy-other": provider === OTHER_PROVIDER && otherProvider.trim().length < 2 ? "Enter your insurer's name" : null,
    "policy-holder": holderName.trim().length >= 2 ? null : "Enter the policyholder's name",
    "policy-reference": reference.trim().length >= 3 ? null : "Enter the policy reference from your policy documents",
    "policy-dob": !dateOfBirth ? "Enter the policyholder's date of birth" : dateOfBirth < today() ? null : "The date of birth must be in the past",
    "policy-consent": consent ? null : "Agree to your policy being checked with your insurer",
  }
  const shown = showErrors ? errors : {}
  const fieldProps = (id: string) => ({ id, "aria-invalid": Boolean(shown[id]), "aria-describedby": shown[id] ? `${id}-error` : undefined })

  const handleSubmit = async () => {
    const firstInvalid = Object.keys(errors).find((key) => errors[key])
    if (firstInvalid) {
      setShowErrors(true)
      document.getElementById(firstInvalid)?.focus()
      return
    }
    setSendError(null)
    setIsSending(true)
    try {
      const policy = await insuranceService.linkPolicy({
        providerName,
        policyNumber: reference.trim(),
        policyHolderName: holderName.trim(),
        dateOfBirth,
        verificationConsent: true,
      })
      router.replace(`${ROUTES.PORTAL.INSURANCE_LINKED}?id=${encodeURIComponent(policy.id)}`)
    } catch (cause) {
      setSendError(getApiErrorMessage(cause, "We couldn't link your policy. Please try again."))
      setIsSending(false)
    }
  }

  const providerOptions = [
    { value: "", label: providers.isLoading ? "Loading insurers…" : "Choose your insurer" },
    ...(providers.data ?? []).map((item) => ({ value: item.name, label: item.name })),
    { value: OTHER_PROVIDER, label: "Another insurer" },
  ]

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Link your policy" description="Use the details on your policy documents to connect your cover." />

      {providers.error && <ErrorState message={providers.error} onRetry={providers.reload} />}

      <div>
        <FieldError id="policy-provider" message={shown["policy-provider"]} />
        <SelectField id="policy-provider" label="Provider" value={provider} options={providerOptions} onChange={setProvider} />
      </div>

      {provider === OTHER_PROVIDER && (
        <div>
          <label htmlFor="policy-other" className={FIELD_LABEL}>
            Insurer name
          </label>
          <FieldError id="policy-other" message={shown["policy-other"]} />
          <input
            {...fieldProps("policy-other")}
            type="text"
            value={otherProvider}
            onChange={(event) => setOtherProvider(event.target.value)}
            maxLength={100}
            className={cn(FIELD, "min-h-[52px]", shown["policy-other"] && INVALID)}
          />
        </div>
      )}

      <div>
        <label htmlFor="policy-holder" className={FIELD_LABEL}>
          Policyholder name
        </label>
        <FieldError id="policy-holder" message={shown["policy-holder"]} />
        <input
          {...fieldProps("policy-holder")}
          type="text"
          autoComplete="name"
          value={holderName}
          onChange={(event) => setHolder(event.target.value)}
          maxLength={100}
          className={cn(FIELD, "min-h-[52px]", shown["policy-holder"] && INVALID)}
        />
      </div>

      <div>
        <label htmlFor="policy-reference" className={FIELD_LABEL}>
          Policy reference
        </label>
        <FieldError id="policy-reference" message={shown["policy-reference"]} />
        <input
          {...fieldProps("policy-reference")}
          type="text"
          autoCapitalize="characters"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          maxLength={100}
          className={cn(FIELD, "min-h-[52px]", shown["policy-reference"] && INVALID)}
        />
      </div>

      <div>
        <label htmlFor="policy-dob" className={FIELD_LABEL}>
          Date of birth
        </label>
        <FieldError id="policy-dob" message={shown["policy-dob"]} />
        <input
          {...fieldProps("policy-dob")}
          type="date"
          max={today()}
          value={dateOfBirth}
          onChange={(event) => setDateOfBirth(event.target.value)}
          className={cn(FIELD, "min-h-[52px]", shown["policy-dob"] && INVALID)}
        />
      </div>

      <div>
        <FieldError id="policy-consent" message={shown["policy-consent"]} />
        <span id="policy-consent" tabIndex={-1} className="block focus:outline-none">
          <CheckboxField checked={consent} onChange={setConsent}>
            I agree to LifeCome Health checking this policy with my insurer.
          </CheckboxField>
        </span>
      </div>

      {sendError && <ErrorState message={sendError} />}

      <button type="button" onClick={handleSubmit} disabled={isSending} className={actionButtonClass("primary", "justify-center")}>
        {isSending ? "Linking…" : "Link policy"}
      </button>
    </PageContainer>
  )
}

// ─── Policy linked ───────────────────────────────────────────────────────────

export function PolicyLinked() {
  const id = useSearchParams().get("id")
  const policy = useResource<InsurancePolicy | null>(id, fetchPolicy, "We couldn't load your policy details.")
  const data = policy.data

  return (
    <PageContainer className="space-y-6 pt-4 sm:pt-6">
      <span aria-hidden className="mx-auto w-[88px] h-[88px] rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
        <Check className="w-10 h-10" strokeWidth={2.25} />
      </span>

      <div role="status">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-slate-900 tracking-tight leading-tight">Policy linked</h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          {data && data.status === "verified"
            ? "Your policy is connected to your account. Cover for a specific service still needs to be checked."
            : `Your policy is connected to your account. We'll verify it with ${data?.providerName ?? "your insurer"}, and you can check cover for a service once it's verified.`}
        </p>
      </div>

      {policy.isLoading && <LoadingCards count={1} label="Loading your policy details" />}
      {policy.error && <ErrorState message={policy.error} onRetry={policy.reload} />}
      {data && <SummaryList rows={policyRows(data)} />}

      <div className="space-y-3">
        <Link href={id ? policyHref(id) : ROUTES.PORTAL.INSURANCE_POLICIES} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
          View policy
        </Link>
        <Link href={id ? checkCoverHref(id) : ROUTES.PORTAL.INSURANCE_CHECK_COVER} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Check service cover
        </Link>
      </div>
    </PageContainer>
  )
}

// ─── My policies ─────────────────────────────────────────────────────────────

export function MyPolicies() {
  const policies = useResource("mine", fetchPolicies, "We couldn't load your policies.")

  return (
    <PageContainer className="space-y-5">
      <PageHeader title="My policies" description="The insurance policies linked to your account." />

      {policies.isLoading && <LoadingCards count={2} label="Loading your policies" />}
      {policies.error && <ErrorState message={policies.error} onRetry={policies.reload} />}

      {policies.data && policies.data.length === 0 && (
        <EmptyState
          icon={ShieldCheck}
          title="No policies linked"
          description="Link a policy to see its details here and check cover before you book."
          action={
            <Link href={ROUTES.PORTAL.INSURANCE_LINK} className={actionButtonClass("primary", "justify-center px-5")}>
              Link a policy
            </Link>
          }
        />
      )}

      {policies.data && policies.data.length > 0 && (
        <>
          <ul className={CARD_GRID}>
            {policies.data.map((policy) => (
              <li key={policy.id}>
                <ServiceRow
                  size="lg"
                  item={{
                    title: policy.providerName,
                    description: `${policy.policyNumber} · ${POLICY_STATUS_LABELS[policy.status]}`,
                    href: policyHref(policy.id),
                    icon: FileText,
                    tone: "blue",
                  }}
                />
              </li>
            ))}
          </ul>
          <Link href={ROUTES.PORTAL.INSURANCE_LINK} className={actionButtonClass("outline", "justify-center border-blue-200")}>
            Link another policy
          </Link>
        </>
      )}
    </PageContainer>
  )
}

// ─── Policy details ──────────────────────────────────────────────────────────

const COVER_EXPLANATIONS: Record<InsurancePolicy["status"], (provider: string) => string> = {
  verification_pending: (provider) =>
    `We're checking this policy with ${provider}. Cover for a service can't be confirmed until it's verified.`,
  verified: (provider) =>
    `${provider} has confirmed this policy. Benefits, exclusions, excesses and limits are set out in your policy documents. Check a service before you book to see whether it may be covered.`,
  rejected: (provider) =>
    `${provider} couldn't confirm this policy. Check the details match your policy documents, or contact insurance support.`,
  unable_to_verify: (provider) =>
    `${provider} couldn't confirm this policy. Check the details match your policy documents, or contact insurance support.`,
  expired: () => "This policy has ended. Link your current policy to check cover.",
}

export function PolicyDetail({ id }: { id: string }) {
  const router = useRouter()
  const policy = useResource<InsurancePolicy | null>(id, fetchPolicy, "We couldn't load this policy.")
  const [confirming, setConfirming] = useState(false)
  const [isUnlinking, setIsUnlinking] = useState(false)
  const [unlinkError, setUnlinkError] = useState<string | null>(null)
  const data = policy.data

  const handleUnlink = async () => {
    setUnlinkError(null)
    setIsUnlinking(true)
    try {
      await insuranceService.unlinkPolicy(id)
      router.replace(ROUTES.PORTAL.INSURANCE_POLICIES)
    } catch (cause) {
      setUnlinkError(getApiErrorMessage(cause, "We couldn't unlink this policy. Please try again."))
      setIsUnlinking(false)
    }
  }

  if (!data) {
    return (
      <PageContainer className="space-y-4">
        {policy.isLoading && <LoadingCards count={3} label="Loading your policy" />}
        {policy.error && <ErrorState message={policy.error} onRetry={policy.reload} />}
      </PageContainer>
    )
  }

  return (
    <PageContainer className="space-y-5">
      <PageHeader title={`${data.providerName} policy`} description="Linked to your LifeCome account." />

      <SummaryList rows={policyRows(data)} />

      <section aria-labelledby="policy-cover" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
        <h2 id="policy-cover" className="text-lg font-bold text-slate-900">
          Understanding your cover
        </h2>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">{COVER_EXPLANATIONS[data.status](data.providerName)}</p>
      </section>

      <div className={CARD_GRID}>
        <ServiceRow
          size="lg"
          item={{
            title: "Policy documents",
            description: "Ask for your schedule, wording and key information",
            href: `${INSURANCE_SUPPORT_HREF}&subject=${encodeURIComponent(`Policy documents: ${data.providerName} ${data.policyNumber}`)}`,
            icon: FileText,
            tone: "blue",
          }}
        />
        <ServiceRow
          size="lg"
          item={{ title: "Check a service", description: "Find out whether a particular service may be covered", href: checkCoverHref(id), icon: Check, tone: "blue" }}
        />
        <ServiceRow
          size="lg"
          item={{ title: "Contact insurance support", description: "Ask about this policy or a claim", href: INSURANCE_SUPPORT_HREF, icon: MessageSquareText, tone: "blue" }}
        />
      </div>

      {confirming ? (
        <section aria-labelledby="unlink-confirm" className="rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <h2 id="unlink-confirm" className="text-base font-bold text-slate-900">
            Unlink this policy?
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            It will be removed from your account. Your cover with {data.providerName} doesn&rsquo;t change, and you can link it again later.
          </p>
          {unlinkError && <ErrorState message={unlinkError} />}
          <div className="space-y-2.5">
            <button type="button" onClick={handleUnlink} disabled={isUnlinking} className={actionButtonClass("primary", "justify-center")}>
              {isUnlinking ? "Unlinking…" : "Unlink policy"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={actionButtonClass("outline", "justify-center border-blue-200")}>
              Keep policy
            </button>
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="mx-auto block text-[15px] font-semibold text-[#0062F5] hover:underline underline-offset-2 cursor-pointer"
        >
          Unlink policy
        </button>
      )}
    </PageContainer>
  )
}
