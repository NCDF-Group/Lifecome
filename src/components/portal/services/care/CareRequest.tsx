"use client"

import React, { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { CheckboxField, FIELD, FIELD_LABEL, RadioCard, SelectField, StepLayout } from "@/components/portal/booking/shared"
import { ErrorState } from "@/components/portal/ui"
import { useAuth } from "@/context/AuthContext"
import { getApiErrorMessage } from "@/lib/api-client"
import {
  PREFERRED_DAYS,
  PREFERRED_TIMES,
  START_WINDOWS,
  SUPPORT_TYPES,
  CARE_LIMITS,
  CARE_SERVICES,
  daysLabel,
  isSupportType,
  supportLabel,
  timeLabel,
  type CareAssessmentRequestInput,
  type PreferredDays,
  type PreferredTime,
  type StartWindow,
  type SupportType,
} from "@/lib/care"
import { ROUTES } from "@/lib/constants"
import { UK_PHONE, compactPhone } from "@/lib/phone"
import { cn } from "@/lib/utils"
import { careService } from "@/services/care.service"

const REQUEST_PATH = ROUTES.PORTAL.CARE_REQUEST
const stepPath = (step: number) => `${REQUEST_PATH}?step=${step}`
const TOTAL_STEPS = 4
const CONTINUE_BUTTON = actionButtonClass("primary", "justify-center")
const INVALID = "border-red-400 focus:border-red-500 focus:ring-red-100"
const DETAILS_MAX_LENGTH = CARE_LIMITS.additionalNotes

// Full UK postcode, e.g. "SW1A 1AA" or "M1 1AE"
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i

/** "sw1a1aa" → "SW1A 1AA" */
function formatPostcode(value: string) {
  const compact = value.replace(/\s+/g, "").toUpperCase()
  return compact.length > 3 ? `${compact.slice(0, -3)} ${compact.slice(-3)}` : compact
}

type Recipient = "self" | "other"

interface CareRequestForm {
  recipient: Recipient
  /** Null until edited, so it can follow the patient's own name while "Myself" is chosen */
  name: string | null
  postcode: string
  permission: boolean
  supportType: SupportType
  supportDetails: string
  accessPreferences: string
  preferredDays: PreferredDays
  preferredTime: PreferredTime
  startWindow: StartWindow
  /** Null until edited, so it can start as the number on the patient's account */
  contactNumber: string | null
  contactConsent: boolean
}

const INITIAL_FORM: CareRequestForm = {
  recipient: "self",
  name: null,
  postcode: "",
  permission: false,
  supportType: SUPPORT_TYPES[0].value,
  supportDetails: "",
  accessPreferences: "",
  preferredDays: PREFERRED_DAYS[0].value,
  preferredTime: PREFERRED_TIMES[0].value,
  startWindow: START_WINDOWS[0].value,
  contactNumber: null,
  contactConsent: false,
}

interface Defaults {
  ownName: string
  ownPhone: string
}

const recipientName = (form: CareRequestForm, defaults: Defaults) => form.name ?? (form.recipient === "self" ? defaults.ownName : "")
const contactNumber = (form: CareRequestForm, defaults: Defaults) => form.contactNumber ?? defaults.ownPhone

type Errors = Record<string, string | null>
const hasErrors = (errors: Errors) => Object.values(errors).some(Boolean)

function getStepOneErrors(form: CareRequestForm, defaults: Defaults): Errors {
  return {
    "care-name": recipientName(form, defaults).trim()
      ? null
      : form.recipient === "self"
        ? "Enter your name"
        : "Enter the name of the person who needs care",
    "care-postcode": !form.postcode.trim()
      ? "Enter the postcode where care is needed"
      : UK_POSTCODE.test(form.postcode.trim())
        ? null
        : "Enter a full UK postcode, like SW1A 1AA",
    "care-permission": form.recipient === "other" && !form.permission ? "Confirm you have their permission to share their information" : null,
  }
}

const getStepTwoErrors = (form: CareRequestForm): Errors => ({
  "care-details": form.supportDetails.trim() ? null : "Tell us about the support needed",
})

function getStepThreeErrors(form: CareRequestForm, defaults: Defaults): Errors {
  const phone = compactPhone(contactNumber(form, defaults))
  return {
    "care-phone": !phone ? "Enter a contact number" : UK_PHONE.test(phone) ? null : "Enter a UK phone number, like 07700 900123",
  }
}

/** A step can only open once the ones before it are complete, e.g. after a refresh clears the form. */
function getFurthestStep(form: CareRequestForm, defaults: Defaults) {
  if (hasErrors(getStepOneErrors(form, defaults))) return 1
  if (hasErrors(getStepTwoErrors(form))) return 2
  if (hasErrors(getStepThreeErrors(form, defaults))) return 3
  return 4
}

interface StepProps {
  form: CareRequestForm
  update: (changes: Partial<CareRequestForm>) => void
  goTo: (step: number) => void
  defaults: Defaults
  /** Where step 1's Back goes: the care service the request was started from, or Care */
  startHref: string
}

function FieldError({ id, message }: { id: string; message: string | null | undefined }) {
  if (!message) return null
  return (
    <p id={`${id}-error`} className="mb-2 text-sm font-medium text-red-600">
      {message}
    </p>
  )
}

/** Shows a step's errors only once Continue has been tried, then moves focus to the first one. */
function useStepValidation(errors: Errors, onValid: () => void) {
  const [showErrors, setShowErrors] = useState(false)
  const shown: Errors = showErrors ? errors : {}
  const attempt = () => {
    const firstInvalid = Object.keys(errors).find((key) => errors[key])
    if (firstInvalid) {
      setShowErrors(true)
      document.getElementById(firstInvalid)?.focus()
      return
    }
    onValid()
  }
  const fieldProps = (id: string) => ({
    id,
    "aria-invalid": Boolean(shown[id]),
    "aria-describedby": shown[id] ? `${id}-error` : undefined,
  })
  return { shown, attempt, fieldProps }
}

function WhoIsTheCareFor({ form, update, goTo, defaults, startHref }: StepProps) {
  const { shown, attempt, fieldProps } = useStepValidation(getStepOneErrors(form, defaults), () => {
    update({ postcode: formatPostcode(form.postcode) })
    goTo(2)
  })

  return (
    <StepLayout step={1} totalSteps={TOTAL_STEPS} backHref={startHref} title="Who is the care for?" description="Tell us who needs support.">
      <div role="radiogroup" aria-label="Who is the care for?" className="space-y-3">
        <RadioCard
          name="care-recipient"
          title="Myself"
          description="I am requesting care for myself"
          checked={form.recipient === "self"}
          onChange={() => update({ recipient: "self" })}
        />
        <RadioCard
          name="care-recipient"
          title="Someone else"
          description="I am helping arrange care for another person"
          checked={form.recipient === "other"}
          // Their name isn't the patient's own, so a name that was following it is cleared
          onChange={() => update({ recipient: "other", name: form.name ?? "" })}
        />
      </div>

      <div>
        <label htmlFor="care-name" className={FIELD_LABEL}>
          Care recipient&rsquo;s name
        </label>
        <FieldError id="care-name" message={shown["care-name"]} />
        <input
          {...fieldProps("care-name")}
          type="text"
          autoComplete={form.recipient === "self" ? "name" : "off"}
          value={recipientName(form, defaults)}
          onChange={(event) => update({ name: event.target.value })}
          maxLength={CARE_LIMITS.recipientName}
          className={cn(FIELD, "min-h-[52px]", shown["care-name"] && INVALID)}
        />
      </div>

      <div>
        <label htmlFor="care-postcode" className={FIELD_LABEL}>
          Care location postcode
        </label>
        <FieldError id="care-postcode" message={shown["care-postcode"]} />
        <input
          {...fieldProps("care-postcode")}
          type="text"
          autoComplete={form.recipient === "self" ? "postal-code" : "off"}
          autoCapitalize="characters"
          value={form.postcode}
          onChange={(event) => update({ postcode: event.target.value })}
          onBlur={() => form.postcode.trim() && update({ postcode: formatPostcode(form.postcode) })}
          maxLength={10}
          className={cn(FIELD, "min-h-[52px] uppercase", shown["care-postcode"] && INVALID)}
        />
      </div>

      {/* Only asked when the request is for someone else; nothing needs permission to share your own details */}
      {form.recipient === "other" && (
        <div>
          <FieldError id="care-permission" message={shown["care-permission"]} />
          <span id="care-permission" tabIndex={-1} className="block focus:outline-none">
            <CheckboxField checked={form.permission} onChange={(permission) => update({ permission })}>
              I have permission to share the care recipient&rsquo;s information.
            </CheckboxField>
          </span>
        </div>
      )}

      <button type="button" onClick={attempt} className={CONTINUE_BUTTON}>
        Continue
      </button>
    </StepLayout>
  )
}

function WhatSupportIsNeeded({ form, update, goTo }: StepProps) {
  const { shown, attempt, fieldProps } = useStepValidation(getStepTwoErrors(form), () => goTo(3))

  return (
    <StepLayout
      step={2}
      totalSteps={TOTAL_STEPS}
      backHref={stepPath(1)}
      onBack={() => goTo(1)}
      title="What support is needed?"
      description="Your coordinator will discuss the details with you."
    >
      <SelectField
        id="care-support-type"
        label="Main type of support"
        value={form.supportType}
        options={[...SUPPORT_TYPES]}
        onChange={(value) => update({ supportType: value as SupportType })}
      />

      <div>
        <label htmlFor="care-details" className={FIELD_LABEL}>
          Tell us about the support needed
        </label>
        <FieldError id="care-details" message={shown["care-details"]} />
        <textarea
          {...fieldProps("care-details")}
          value={form.supportDetails}
          onChange={(event) => update({ supportDetails: event.target.value })}
          rows={4}
          maxLength={DETAILS_MAX_LENGTH}
          placeholder="For example, help getting washed and dressed in the morning"
          className={cn(FIELD, "py-3 resize-y min-h-[112px] placeholder:text-slate-400", shown["care-details"] && INVALID)}
        />
      </div>

      <div>
        <label htmlFor="care-access" className={FIELD_LABEL}>
          Access or communication preferences <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id="care-access"
          value={form.accessPreferences}
          onChange={(event) => update({ accessPreferences: event.target.value })}
          rows={4}
          maxLength={CARE_LIMITS.accessibilityNeeds}
          placeholder="For example, please call before visiting, or a key safe is by the door"
          className={cn(FIELD, "py-3 resize-y min-h-[112px] placeholder:text-slate-400")}
        />
      </div>

      <button type="button" onClick={attempt} className={CONTINUE_BUTTON}>
        Continue
      </button>
    </StepLayout>
  )
}

function WhenWouldSupportHelp({ form, update, goTo, defaults }: StepProps) {
  const { shown, attempt, fieldProps } = useStepValidation(getStepThreeErrors(form, defaults), () => goTo(4))

  return (
    <StepLayout
      step={3}
      totalSteps={TOTAL_STEPS}
      backHref={stepPath(2)}
      onBack={() => goTo(2)}
      title="When would support help?"
      description="These are preferences. Your care team will confirm availability."
    >
      <SelectField
        id="care-days"
        label="Preferred days"
        value={form.preferredDays}
        options={[...PREFERRED_DAYS]}
        onChange={(value) => update({ preferredDays: value as PreferredDays })}
      />
      <SelectField
        id="care-time"
        label="Preferred time"
        value={form.preferredTime}
        options={[...PREFERRED_TIMES]}
        onChange={(value) => update({ preferredTime: value as PreferredTime })}
      />
      <SelectField
        id="care-start"
        label="When would you like to start?"
        value={form.startWindow}
        options={[...START_WINDOWS]}
        onChange={(value) => update({ startWindow: value as StartWindow })}
      />

      <div>
        <label htmlFor="care-phone" className={FIELD_LABEL}>
          Best contact number
        </label>
        <FieldError id="care-phone" message={shown["care-phone"]} />
        <input
          {...fieldProps("care-phone")}
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          value={contactNumber(form, defaults)}
          onChange={(event) => update({ contactNumber: event.target.value })}
          maxLength={20}
          className={cn(FIELD, "min-h-[52px]", shown["care-phone"] && INVALID)}
        />
      </div>

      <button type="button" onClick={attempt} className={CONTINUE_BUTTON}>
        Continue
      </button>
    </StepLayout>
  )
}

function toRequestBody(form: CareRequestForm, defaults: Defaults): CareAssessmentRequestInput {
  return {
    forWhom: form.recipient === "self" ? "myself" : "someone_else",
    recipientName: recipientName(form, defaults).trim(),
    authorityEstablished: form.recipient === "other" && form.permission,
    postcode: formatPostcode(form.postcode),
    supportRequested: [supportLabel(form.supportType)],
    additionalNotes: form.supportDetails.trim(),
    accessibilityNeeds: form.accessPreferences.trim() || undefined,
    preferredDays: form.preferredDays,
    preferredTime: form.preferredTime,
    startWindow: form.startWindow,
    preferredContactMethod: "phone",
    contactNumber: compactPhone(contactNumber(form, defaults)),
    contactConsent: form.contactConsent,
  }
}

function ReviewCareRequest({ form, update, goTo, defaults }: StepProps) {
  const router = useRouter()
  const [showConsentError, setShowConsentError] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (!form.contactConsent) {
      setShowConsentError(true)
      document.getElementById("care-consent")?.focus()
      return
    }
    setSendError(null)
    setIsSending(true)
    try {
      const request = await careService.createRequest(toRequestBody(form, defaults))
      router.replace(`${ROUTES.PORTAL.CARE_REQUEST_SENT}?id=${encodeURIComponent(request.id)}`)
    } catch (cause) {
      setSendError(getApiErrorMessage(cause, "We couldn't send your care request. Please try again."))
      setIsSending(false)
    }
  }

  return (
    <StepLayout
      step={4}
      totalSteps={TOTAL_STEPS}
      backHref={stepPath(3)}
      onBack={() => goTo(3)}
      title="Review your care request"
      description="Sending this request does not confirm a care package."
    >
      <SummaryList
        rows={[
          { label: "Care for", value: form.recipient === "self" ? "Myself" : recipientName(form, defaults) },
          { label: "Main support", value: supportLabel(form.supportType) },
          { label: "Preferred days", value: daysLabel(form.preferredDays) },
          { label: "Preferred time", value: timeLabel(form.preferredTime) },
          { label: "Next step", value: "Care coordinator assessment" },
        ]}
      />

      <div>
        {showConsentError && !form.contactConsent && (
          <p id="care-consent-error" className="mb-2 text-sm font-medium text-red-600">
            Confirm the care coordination team can contact you
          </p>
        )}
        <span id="care-consent" tabIndex={-1} className="block focus:outline-none">
          <CheckboxField checked={form.contactConsent} onChange={(contactConsent) => update({ contactConsent })}>
            I agree that the care coordination team can contact me about this request.
          </CheckboxField>
        </span>
      </div>

      {sendError && <ErrorState message={sendError} />}

      <button type="button" onClick={handleSubmit} disabled={isSending} className={CONTINUE_BUTTON}>
        {isSending ? "Sending…" : "Send care request"}
      </button>
    </StepLayout>
  )
}

const STEPS = [WhoIsTheCareFor, WhatSupportIsNeeded, WhenWouldSupportHelp, ReviewCareRequest]

export function CareRequest() {
  const { user } = useAuth()
  const defaults: Defaults = {
    ownName: user?.name && !user.name.includes("@") ? user.name : "",
    ownPhone: user?.phone ?? "",
  }
  const searchParams = useSearchParams()
  const requestedStep = Number(searchParams.get("step")) || 1
  // A request started from a care service page begins with that type of support chosen. Read once,
  // because moving between steps replaces the address.
  const [startedFrom] = useState(() => {
    const type = searchParams.get("type")
    return isSupportType(type) ? CARE_SERVICES.find((service) => service.supportType === type) ?? null : null
  })
  const [form, setForm] = useState(() =>
    startedFrom ? { ...INITIAL_FORM, supportType: startedFrom.supportType } : INITIAL_FORM
  )
  const startHref = startedFrom ? `${ROUTES.PORTAL.CARE_SERVICES}/${startedFrom.slug}` : ROUTES.PORTAL.CARE

  const update = (changes: Partial<CareRequestForm>) => setForm((current) => ({ ...current, ...changes }))
  // Steps change in the browser so the answers stay in memory between them
  const goTo = (step: number) => {
    window.history.pushState(null, "", stepPath(step))
    window.scrollTo(0, 0)
  }

  const step = Math.max(1, Math.min(requestedStep, getFurthestStep(form, defaults), TOTAL_STEPS))

  // Brings the URL back to the step shown, or finishing that step would skip ahead to the old one
  useEffect(() => {
    if (requestedStep !== step) window.history.replaceState(null, "", stepPath(step))
  }, [requestedStep, step])

  const Step = STEPS[step - 1]
  return <Step form={form} update={update} goTo={goTo} defaults={defaults} startHref={startHref} />
}
