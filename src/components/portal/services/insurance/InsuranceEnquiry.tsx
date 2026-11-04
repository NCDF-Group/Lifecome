"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Info } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { CheckboxField, FIELD, FIELD_LABEL, SelectField, StepLayout } from "@/components/portal/booking/shared"
import { Notice } from "@/components/portal/messages/shared"
import { PRIMARY_BUTTON } from "@/components/portal/styles"
import { ErrorState, PageContainer } from "@/components/portal/ui"
import { useAuth } from "@/context/AuthContext"
import { getApiErrorMessage } from "@/lib/api-client"
import { COVER_CATEGORIES, INSURANCE_INTERESTS, interestLabel, isInsuranceInterest, type InsuranceInterest } from "@/lib/insurance"
import { ROUTES } from "@/lib/constants"
import { UK_PHONE, compactPhone } from "@/lib/phone"
import { cn } from "@/lib/utils"
import { insuranceService } from "@/services/insurance.service"

const ENQUIRY_PATH = ROUTES.PORTAL.INSURANCE_ENQUIRY
const stepPath = (step: number) => `${ENQUIRY_PATH}?step=${step}`
const TOTAL_STEPS = 3
const CONTINUE_BUTTON = actionButtonClass("primary", "justify-center")
const INVALID = "border-red-400 focus:border-red-500 focus:ring-red-100"
const RECEIVER = "LifeCome insurance team"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const FOR_WHOM = [
  { value: "myself", label: "Myself" },
  { value: "someone_else", label: "Someone else" },
]

interface EnquiryForm {
  interest: InsuranceInterest
  forWhom: "myself" | "someone_else"
  /** Null until edited, so they start as the patient's own account details */
  name: string | null
  email: string | null
  phone: string | null
  consent: boolean
}

interface Defaults {
  name: string
  email: string
  phone: string
}

const value = (field: string | null, fallback: string) => field ?? fallback

function getDetailsErrors(form: EnquiryForm, defaults: Defaults): Record<string, string | null> {
  const email = value(form.email, defaults.email).trim()
  const phone = compactPhone(value(form.phone, defaults.phone))
  return {
    "enquiry-name": value(form.name, defaults.name).trim().length >= 2 ? null : "Enter your name",
    "enquiry-email": !email ? "Enter your email address" : EMAIL.test(email) ? null : "Enter an email address, like name@example.com",
    "enquiry-phone": !phone ? "Enter a contact number" : UK_PHONE.test(phone) ? null : "Enter a UK phone number, like 07700 900123",
  }
}

const hasErrors = (errors: Record<string, string | null>) => Object.values(errors).some(Boolean)

function FieldError({ id, message }: { id: string; message: string | null | undefined }) {
  if (!message) return null
  return (
    <p id={`${id}-error`} className="mb-2 text-sm font-medium text-red-600">
      {message}
    </p>
  )
}

interface StepProps {
  form: EnquiryForm
  update: (changes: Partial<EnquiryForm>) => void
  goTo: (step: number) => void
  defaults: Defaults
  startHref: string
}

function YourOptions({ form, update, goTo, defaults, startHref }: StepProps) {
  const errors = getDetailsErrors(form, defaults)
  const [showErrors, setShowErrors] = useState(false)
  const shown = showErrors ? errors : {}
  const fieldProps = (id: string) => ({ id, "aria-invalid": Boolean(shown[id]), "aria-describedby": shown[id] ? `${id}-error` : undefined })

  const handleContinue = () => {
    const firstInvalid = Object.keys(errors).find((key) => errors[key])
    if (firstInvalid) {
      setShowErrors(true)
      document.getElementById(firstInvalid)?.focus()
      return
    }
    goTo(2)
  }

  const textField = (id: string, label: string, field: "name" | "email" | "phone", props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <FieldError id={id} message={shown[id]} />
      <input
        {...fieldProps(id)}
        {...props}
        value={value(form[field], defaults[field])}
        onChange={(event) => update({ [field]: event.target.value })}
        className={cn(FIELD, "min-h-[52px]", shown[id] && INVALID)}
      />
    </div>
  )

  return (
    <StepLayout
      step={1}
      totalSteps={TOTAL_STEPS}
      backHref={startHref}
      title="Explore your options"
      description="Tell us what you're interested in and how to contact you."
    >
      <SelectField
        id="enquiry-interest"
        label="Product interest"
        value={form.interest}
        options={[...INSURANCE_INTERESTS]}
        onChange={(interest) => update({ interest: interest as InsuranceInterest })}
      />
      <SelectField
        id="enquiry-for"
        label="Who is the enquiry for?"
        value={form.forWhom}
        options={FOR_WHOM}
        onChange={(forWhom) => update({ forWhom: forWhom as EnquiryForm["forWhom"] })}
      />
      {textField("enquiry-name", "Name", "name", { type: "text", autoComplete: "name", maxLength: 120 })}
      {textField("enquiry-email", "Email", "email", { type: "email", autoComplete: "email", inputMode: "email", maxLength: 200 })}
      {textField("enquiry-phone", "Contact number", "phone", { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 20 })}

      <button type="button" onClick={handleContinue} className={CONTINUE_BUTTON}>
        Continue
      </button>
    </StepLayout>
  )
}

function ReviewEnquiry({ form, update, goTo, defaults }: StepProps) {
  const [showConsentError, setShowConsentError] = useState(false)

  const handleContinue = () => {
    if (!form.consent) {
      setShowConsentError(true)
      document.getElementById("enquiry-consent")?.focus()
      return
    }
    goTo(3)
  }

  return (
    <StepLayout
      step={2}
      totalSteps={TOTAL_STEPS}
      backHref={stepPath(1)}
      onBack={() => goTo(1)}
      title="Review your enquiry"
      description="The insurance team will explain the options available and the next steps."
    >
      <SummaryList
        rows={[
          { label: "Interest", value: interestLabel(form.interest) },
          { label: "Enquiry for", value: form.forWhom === "myself" ? "Myself" : "Someone else" },
          { label: "Name", value: value(form.name, defaults.name).trim() },
          { label: "Email", value: value(form.email, defaults.email).trim() },
          { label: "Contact number", value: value(form.phone, defaults.phone).trim() },
          { label: "Sent to", value: RECEIVER },
        ]}
      />

      <div>
        {showConsentError && !form.consent && (
          <p id="enquiry-consent-error" className="mb-2 text-sm font-medium text-red-600">
            Agree to share these details with the insurance team
          </p>
        )}
        <span id="enquiry-consent" tabIndex={-1} className="block focus:outline-none">
          <CheckboxField checked={form.consent} onChange={(consent) => update({ consent })}>
            I agree to share these details with the {RECEIVER} so they can contact me about this enquiry.
          </CheckboxField>
        </span>
      </div>

      <Notice icon={Info}>This is an enquiry, not a quotation, insurance recommendation or purchase.</Notice>

      <button type="button" onClick={handleContinue} className={CONTINUE_BUTTON}>
        Continue
      </button>
    </StepLayout>
  )
}

function WhatHappensNext({ form, goTo, defaults }: StepProps) {
  const router = useRouter()
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const handleSend = async () => {
    setSendError(null)
    setIsSending(true)
    try {
      const enquiry = await insuranceService.createEnquiry({
        interest: form.interest,
        forWhom: form.forWhom,
        name: value(form.name, defaults.name).trim(),
        email: value(form.email, defaults.email).trim(),
        phone: compactPhone(value(form.phone, defaults.phone)),
        consentToShare: true,
      })
      router.replace(`${ROUTES.PORTAL.INSURANCE_ENQUIRY_SENT}?ref=${encodeURIComponent(enquiry.reference)}`)
    } catch (cause) {
      setSendError(getApiErrorMessage(cause, "We couldn't send your enquiry. Please try again."))
      setIsSending(false)
    }
  }

  return (
    <StepLayout
      step={3}
      totalSteps={TOTAL_STEPS}
      backHref={stepPath(2)}
      onBack={() => goTo(2)}
      title="What happens next"
      description="The insurance team handles your enquiry from here."
    >
      <section aria-labelledby="enquiry-receiver" className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 sm:p-5">
        <h2 id="enquiry-receiver" className="text-lg font-bold text-slate-900">
          {RECEIVER}
        </h2>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          They&rsquo;ll contact you to talk through your enquiry. Any quotation, cover and price comes from the insurance
          provider, who confirms eligibility and explains cover and exclusions first.
        </p>
      </section>

      <Notice icon={Info}>Sending this enquiry doesn&rsquo;t commit you to anything.</Notice>

      {sendError && <ErrorState message={sendError} />}

      <div className="space-y-3">
        <button type="button" onClick={handleSend} disabled={isSending} className={CONTINUE_BUTTON}>
          {isSending ? "Sending…" : "Send enquiry"}
        </button>
        <Link href={ROUTES.PORTAL.INSURANCE} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Return to Insurance
        </Link>
      </div>
    </StepLayout>
  )
}

const STEPS = [YourOptions, ReviewEnquiry, WhatHappensNext]

export function InsuranceEnquiry() {
  const { user } = useAuth()
  const defaults: Defaults = {
    name: user?.name && !user.name.includes("@") ? user.name : "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  }
  const searchParams = useSearchParams()
  const requestedStep = Number(searchParams.get("step")) || 1
  // An enquiry started from a cover page begins with that interest. Read once, because moving between steps replaces the address.
  const [startInterest] = useState(() => {
    const interest = searchParams.get("interest")
    return isInsuranceInterest(interest) ? interest : null
  })
  const [form, setForm] = useState<EnquiryForm>(() => ({
    interest: startInterest ?? INSURANCE_INTERESTS[0].value,
    forWhom: "myself",
    name: null,
    email: null,
    phone: null,
    consent: false,
  }))

  const update = (changes: Partial<EnquiryForm>) => setForm((current) => ({ ...current, ...changes }))
  // Steps change in the browser so the answers stay in memory between them
  const goTo = (step: number) => {
    window.history.pushState(null, "", stepPath(step))
    window.scrollTo(0, 0)
  }

  // A step can only open once the ones before it are complete, e.g. after a refresh clears the form
  const furthest = hasErrors(getDetailsErrors(form, defaults)) ? 1 : form.consent ? 3 : 2
  const step = Math.max(1, Math.min(requestedStep, furthest, TOTAL_STEPS))

  useEffect(() => {
    if (requestedStep !== step) window.history.replaceState(null, "", stepPath(step))
  }, [requestedStep, step])

  const startCategory = COVER_CATEGORIES.find((category) => category.interest === startInterest)
  const startHref = startCategory ? `${ROUTES.PORTAL.INSURANCE_EXPLORE}/${startCategory.slug}` : ROUTES.PORTAL.INSURANCE
  const Step = STEPS[step - 1]
  return <Step form={form} update={update} goTo={goTo} defaults={defaults} startHref={startHref} />
}

export function InsuranceEnquirySent() {
  const reference = useSearchParams().get("ref")
  return (
    <PageContainer className="space-y-6 pt-4 sm:pt-6">
      <span aria-hidden className="mx-auto w-[88px] h-[88px] rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
        <Check className="w-10 h-10" strokeWidth={2.25} />
      </span>

      <div role="status">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-slate-900 tracking-tight leading-tight">Your enquiry is in</h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          The {RECEIVER} will contact you about your options. No quotation or policy has been issued.
        </p>
      </div>

      {reference && <SummaryList rows={[{ label: "Reference", value: reference }]} />}

      <div className="space-y-3">
        <Link href={ROUTES.PORTAL.INSURANCE} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
          Return to Insurance
        </Link>
        <Link href={ROUTES.PORTAL.INSURANCE_LINK} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Link a policy
        </Link>
      </div>
    </PageContainer>
  )
}
