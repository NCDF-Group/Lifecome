"use client"

import React, { useEffect, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { AlertTriangle, Info, Lock } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { CheckboxField, FIELD, FIELD_LABEL, RadioCard, SelectField, StepLayout } from "@/components/portal/booking/shared"
import { BranchList, formatClinicAddress } from "@/components/portal/clinics/BranchList"
import { Notice } from "@/components/portal/messages/shared"
import { ErrorState, LoadingCards } from "@/components/portal/ui"
import { useResource } from "@/hooks/useResource"
import { getApiErrorMessage } from "@/lib/api-client"
import { formatLongDate, toUkDayKey } from "@/lib/appointments"
import { ROUTES } from "@/lib/constants"
import { FUNDING_OPTIONS } from "@/lib/funding"
import { CHECK_NAMES, CHECK_PATHS, FUNDING_ROUTES, bookingStorageKey, ukLocalToIso, type CheckType, type FundingRoute } from "@/lib/labTests"
import { formatPrice } from "@/lib/shop"
import { QUOTE_UNAVAILABLE, labTestsService } from "@/services/labTests.service"

/** Every check is booked through these steps */
export type BookableCheck = CheckType

const TOTAL_STEPS = 5
const NOTES_MAX_LENGTH = 1000

const AGE_GROUPS = [
  { value: "18_plus", label: "18 or over" },
  { value: "under_18", label: "Under 18" },
]
const URGENT_OPTIONS = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
]
const SYMPTOM_OPTIONS = [
  { value: "none", label: "No symptoms" },
  { value: "some", label: "I have symptoms" },
]
const NOTIFICATION_OPTIONS = [
  { value: "in_app", label: "In-app notification only" },
  { value: "email", label: "Email me when there's an update" },
  { value: "sms", label: "Text me when there's an update" },
]
const CALLBACK_OPTIONS = [
  { value: "ask_first", label: "Ask in the app first" },
  { value: "yes", label: "Yes, you can call me" },
  { value: "no", label: "No, please don't call me" },
]
const VISIT_TIMES = ["09:00", "09:30", "10:30", "11:00", "13:30", "14:30", "15:30"]
const DEFAULT_TIME = "10:30"
const VISIT_DAY_COUNT = 10

interface Answers {
  ageGroup: string
  urgent: string
  symptoms: string
  notes: string
  understood: boolean
  notification: string
  callback: string
  contactUnderstood: boolean
  date: string
  time: string
  /** The branch chosen for the visit, and how it reads, so the review needn't load it again */
  clinicId: string
  clinicLabel: string
  funding: FundingRoute
}

const EMPTY_ANSWERS: Answers = {
  ageGroup: "18_plus",
  urgent: "no",
  symptoms: "none",
  notes: "",
  understood: false,
  notification: "in_app",
  callback: "ask_first",
  contactUnderstood: false,
  date: "",
  time: DEFAULT_TIME,
  clinicId: "",
  clinicLabel: "",
  funding: "self_pay",
}

// Kept for this tab only, so the answers survive moving between steps (and the trip to Stripe) but never outlive the visit
const storageKey = (check: BookableCheck) => bookingStorageKey(check)

function loadAnswers(check: BookableCheck): Answers {
  try {
    return { ...EMPTY_ANSWERS, ...(JSON.parse(sessionStorage.getItem(storageKey(check)) ?? "null") as Partial<Answers> | null) }
  } catch {
    return EMPTY_ANSWERS
  }
}

/** The next weekdays after today, as UK day keys */
function upcomingWeekdays(from = new Date()) {
  const days: string[] = []
  const cursor = new Date(`${toUkDayKey(from.toISOString())}T12:00:00Z`)
  while (days.length < VISIT_DAY_COUNT) {
    cursor.setUTCDate(cursor.getUTCDate() + 1)
    const weekday = cursor.getUTCDay()
    if (weekday !== 0 && weekday !== 6) days.push(cursor.toISOString().slice(0, 10))
  }
  return days
}

const canLeaveStep1 = (answers: Answers) => answers.ageGroup === "18_plus" && answers.urgent === "no" && answers.understood
const canLeaveStep2 = (answers: Answers) => answers.contactUnderstood

const noopSubscribe = () => () => {}

export function TestBooking({ check }: { check: BookableCheck }) {
  // The answers live in this tab's storage, which the server can't see, so the steps wait for the browser
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false)
  if (!isClient) return <LoadingCards count={3} label="Loading your booking" />
  return <BookingSteps check={check} />
}

function BookingSteps({ check }: { check: BookableCheck }) {
  const base = CHECK_PATHS[check]
  const bookingPath = `${base}/book`
  const checkName = CHECK_NAMES[check]
  const [answers, setAnswers] = useState<Answers>(() => loadAnswers(check))
  const [days] = useState(upcomingWeekdays)
  const date = days.includes(answers.date) ? answers.date : days[0]

  const update = (changes: Partial<Answers>) =>
    setAnswers((current) => {
      const next = { ...current, ...changes }
      try {
        sessionStorage.setItem(storageKey(check), JSON.stringify(next))
      } catch {
        // Storage blocked; the answers last until the page is left
      }
      return next
    })

  // A step can't be opened by its address before the ones it depends on are answered
  const requestedStep = Number(useSearchParams().get("step")) || 1
  const reachable = !canLeaveStep1(answers) ? 1 : !canLeaveStep2(answers) ? 2 : TOTAL_STEPS
  const step = Math.max(1, Math.min(requestedStep, reachable))
  useEffect(() => {
    if (requestedStep !== step) window.history.replaceState(null, "", `${bookingPath}?step=${step}`)
  }, [requestedStep, step, bookingPath])

  const goTo = (next: number) => {
    window.history.pushState(null, "", `${bookingPath}?step=${next}`)
    window.scrollTo(0, 0)
  }
  const back = { backHref: step === 1 ? base : `${bookingPath}?step=${step - 1}`, onBack: step === 1 ? undefined : () => goTo(step - 1) }

  if (step === 1) {
    const blocked = answers.ageGroup === "under_18" ? "age" : answers.urgent === "yes" ? "urgent" : null
    return (
      <StepLayout step={1} totalSteps={TOTAL_STEPS} {...back} title="Start with a few checks" description={checkName}>
        <SelectField id="test-age" label="Your age group" value={answers.ageGroup} options={AGE_GROUPS} onChange={(ageGroup) => update({ ageGroup })} />
        <SelectField
          id="test-urgent"
          label="Do you need urgent help, or have a concern about a recent exposure?"
          value={answers.urgent}
          options={URGENT_OPTIONS}
          onChange={(urgent) => update({ urgent })}
        />
        <SelectField id="test-symptoms" label="Do you have symptoms?" value={answers.symptoms} options={SYMPTOM_OPTIONS} onChange={(symptoms) => update({ symptoms })} />

        {blocked === "age" && (
          <Warning>
            This check is for adults aged 18 and over. For advice, speak to your GP or call NHS 111.
          </Warning>
        )}
        {blocked === "urgent" && (
          <Warning>
            Please don&rsquo;t wait for a health check.{" "}
            <Link href={ROUTES.PORTAL.URGENT_HELP} className="font-semibold underline underline-offset-2">
              Get urgent help now
            </Link>
            .
          </Warning>
        )}
        {!blocked && answers.symptoms === "some" && (
          <Notice icon={Info}>
            Your clinician will review your symptoms before confirming any tests. If they&rsquo;re getting worse,{" "}
            <Link href={ROUTES.PORTAL.BOOK} className="font-semibold text-[#0062F5] underline underline-offset-2">
              book a GP appointment
            </Link>{" "}
            instead.
          </Notice>
        )}

        <div>
          <label htmlFor="test-notes" className={FIELD_LABEL}>
            Anything the clinician should know? <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <textarea
            id="test-notes"
            rows={4}
            maxLength={NOTES_MAX_LENGTH}
            value={answers.notes}
            onChange={(event) => update({ notes: event.target.value })}
            className={`${FIELD} py-3 resize-y`}
          />
        </div>

        <CheckboxField checked={answers.understood} onChange={(understood) => update({ understood })}>
          I understand that a clinician must confirm which tests and timing are appropriate.
        </CheckboxField>

        <button type="button" disabled={!canLeaveStep1(answers)} onClick={() => goTo(2)} className={actionButtonClass("primary", "justify-center")}>
          Continue
        </button>

        <Notice icon={Info}>
          This form can&rsquo;t assess symptoms. If you&rsquo;re unwell or worried,{" "}
          <Link href={ROUTES.PORTAL.URGENT_HELP} className="font-semibold text-[#0062F5] underline underline-offset-2">
            get urgent help
          </Link>
          .
        </Notice>
      </StepLayout>
    )
  }

  if (step === 2) {
    return (
      <StepLayout step={2} totalSteps={TOTAL_STEPS} {...back} title="How should we contact you?" description="Your result details belong in your secure account.">
        <SelectField
          id="test-notification"
          label="Preferred notification"
          value={answers.notification}
          options={NOTIFICATION_OPTIONS}
          onChange={(notification) => update({ notification })}
        />
        <SelectField id="test-callback" label="Is a telephone callback safe?" value={answers.callback} options={CALLBACK_OPTIONS} onChange={(callback) => update({ callback })} />

        <CheckboxField checked={answers.contactUnderstood} onChange={(contactUnderstood) => update({ contactUnderstood })}>
          I understand that important clinical concerns may require direct contact.
        </CheckboxField>

        <button type="button" disabled={!canLeaveStep2(answers)} onClick={() => goTo(3)} className={actionButtonClass("primary", "justify-center")}>
          Continue
        </button>

        <Notice icon={Info}>Notifications only ever say that an update is ready. Clinical details never appear in a notification or on your lock screen.</Notice>
      </StepLayout>
    )
  }

  if (step === 3) {
    return (
      <StepLayout step={3} totalSteps={TOTAL_STEPS} {...back} title="Choose your visit" description="Choose a branch · sample collection">
        <BranchList
          selectedId={answers.clinicId || null}
          onSelect={(clinic) => update({ clinicId: clinic.id, clinicLabel: `${clinic.name}, ${formatClinicAddress(clinic)}` })}
          emptyDescription="You can still request a visit. Our team will confirm your branch with you."
        />
        <SelectField
          id="test-date"
          label="Date"
          value={date}
          options={days.map((day) => ({ value: day, label: formatLongDate(`${day}T12:00:00Z`) }))}
          onChange={(value) => update({ date: value })}
        />
        <SelectField
          id="test-time"
          label="Time · UK time"
          value={answers.time}
          options={VISIT_TIMES.map((time) => ({ value: time, label: time }))}
          onChange={(time) => update({ time })}
        />

        <Notice icon={Info}>
          {answers.clinicId
            ? "This is a requested time. We'll confirm your appointment at this branch before your visit."
            : "These are requested times. We'll confirm your branch and appointment before your visit."}
        </Notice>

        <button
          type="button"
          onClick={() => {
            update({ date })
            goTo(4)
          }}
          className={actionButtonClass("primary", "justify-center")}
        >
          Continue
        </button>
      </StepLayout>
    )
  }

  if (step === 4) {
    return (
      <StepLayout step={4} totalSteps={TOTAL_STEPS} {...back} title="How would you like to pay?" description={checkName}>
        <div role="radiogroup" aria-label="How would you like to pay?" className="space-y-3">
          {FUNDING_ROUTES.map((route) => (
            <RadioCard
              key={route.value}
              name="test-funding"
              title={route.title}
              description={route.description}
              checked={answers.funding === route.value}
              onChange={() => update({ funding: route.value })}
            />
          ))}
        </div>
  
        <button type="button" onClick={() => goTo(5)} className={actionButtonClass("primary", "justify-center")}>
          Continue
        </button>
  
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <Info className="w-5 h-5 mt-0.5 text-amber-700 shrink-0" aria-hidden />
          <p className="text-sm text-amber-900">The {checkName} is a paid service. No free entitlement is assumed.</p>
        </div>
      </StepLayout>
    )
  }

  return <ReviewStep check={check} answers={{ ...answers, date }} back={back} />
}

const fetchQuote = (check: string) => labTestsService.getQuote(check as BookableCheck)

/** Step 5: confirm the details and pay the self-pay fee on Stripe's page */
function ReviewStep({ check, answers, back }: { check: BookableCheck; answers: Answers; back: { backHref: string; onBack?: () => void } }) {
  const checkName = CHECK_NAMES[check]
  const selfPay = answers.funding === "self_pay"
  const funding = FUNDING_ROUTES.find((route) => route.value === answers.funding) ?? FUNDING_ROUTES[0]
  const quote = useResource(selfPay ? check : null, fetchQuote, "We couldn't get the price for this check.")
  const paymentCancelled = useSearchParams().get("payment") === "cancelled"
  const [agreed, setAgreed] = useState(false)
  const [isPaying, setIsPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)

  const appointmentAt = ukLocalToIso(answers.date, answers.time)
  const price = quote.data ? formatPrice(quote.data.pricePence) : null

  const handlePay = async () => {
    setPayError(null)
    setIsPaying(true)
    try {
      const notes = answers.notes.trim()
      const { checkoutUrl } = await labTestsService.createOrder({
        checkType: check,
        appointmentAt,
        fundingRoute: "self_pay",
        hasSymptoms: answers.symptoms === "some",
        ...(notes && { notes }),
        notificationPreference: answers.notification,
        callbackPreference: answers.callback,
        ...(answers.clinicId && { clinicId: answers.clinicId }),
        acceptTerms: true,
      })
      window.location.assign(checkoutUrl)
    } catch (cause) {
      setPayError(getApiErrorMessage(cause, "We couldn't open the payment page. Please try again."))
      setIsPaying(false)
    }
  }

  return (
    <StepLayout step={5} totalSteps={TOTAL_STEPS} {...back} title="Review your check" description="Your clinician confirms suitability before collection.">
      {paymentCancelled && <Notice icon={Info}>Your payment wasn&rsquo;t completed, so nothing has been charged. You can try again.</Notice>}

      <SummaryList
        rows={[
          { label: "Check", value: checkName },
          { label: "Appointment", value: `${formatLongDate(appointmentAt)} · ${answers.time}` },
          { label: "Location", value: answers.clinicLabel || quote.data?.location || "To be confirmed" },
          { label: "Funding", value: funding.title },
          ...(selfPay ? [{ label: "Price", value: price ?? "…" }] : []),
        ]}
      />

      {!selfPay ? (
        <>
          <Notice icon={Info}>
            Online payment is for self-pay only. To use {funding.phrase}, our team needs to confirm your cover before
            your check can be booked.
          </Notice>
          <Link
            href={`${ROUTES.PORTAL.NEW_MESSAGE}?team=support&topic=booking_payments&subject=${encodeURIComponent(`Cover check: ${checkName}`)}`}
            className={actionButtonClass("primary", "justify-center")}
          >
            Ask our team to check your cover
          </Link>
          {/* The same page Payment and Cover opens for this route */}
          <Link href={funding.href} className={actionButtonClass("outline", "justify-center border-blue-200")}>
            {funding.action}
          </Link>
          <button type="button" onClick={back.onBack} className={actionButtonClass("outline", "justify-center border-blue-200")}>
            Pay for it myself instead
          </button>
        </>
      ) : (
        <>
          {quote.isLoading && <LoadingCards count={1} label="Loading the price" />}
          {quote.error === QUOTE_UNAVAILABLE ? (
            <>
              <Notice icon={Info}>{QUOTE_UNAVAILABLE}</Notice>
              <Link
                href={`${ROUTES.PORTAL.NEW_MESSAGE}?team=support&topic=booking_payments&subject=${encodeURIComponent(`Booking request: ${checkName}`)}`}
                className={actionButtonClass("primary", "justify-center")}
              >
                Message the team
              </Link>
            </>
          ) : (
            quote.error && <ErrorState message={quote.error} onRetry={quote.reload} />
          )}

          {quote.data && (
            <section aria-labelledby="test-fee" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="test-fee" className="text-base sm:text-[17px] font-bold text-slate-900">
                  Your fee and what it includes
                </h2>
                <span className="text-xl font-bold text-slate-900">{price}</span>
              </div>
              {quote.data.includes.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                  {quote.data.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-sm text-slate-500 leading-relaxed">
                Any further tests or treatment carry separate fees, which are always explained and agreed with you first.
              </p>
            </section>
          )}

          <Notice icon={Lock}>
            You&rsquo;ll pay on Stripe&rsquo;s secure page, where your saved cards are offered. LifeCome never sees or stores your card
            details.{" "}
            <Link href={FUNDING_OPTIONS.selfPay.href} className="font-semibold text-[#0062F5] underline underline-offset-2">
              {FUNDING_OPTIONS.selfPay.action}
            </Link>
          </Notice>

          <CheckboxField checked={agreed} onChange={setAgreed}>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="font-semibold text-[#0062F5] underline underline-offset-2">
              terms
            </Link>{" "}
            and{" "}
            <Link href={ROUTES.PORTAL.CANCELLATION_TERMS} target="_blank" className="font-semibold text-[#0062F5] underline underline-offset-2">
              cancellation policy
            </Link>
            , and understand my clinician will confirm which tests are suitable before my sample is collected.
          </CheckboxField>

          {payError && <ErrorState message={payError} />}

          <button type="button" onClick={handlePay} disabled={!agreed || !quote.data || isPaying} className={actionButtonClass("primary", "justify-center")}>
            <Lock className="w-5 h-5" aria-hidden />
            {isPaying ? "Opening secure payment…" : price ? `Pay ${price} and book` : "Pay and book"}
          </button>
        </>
      )}
    </StepLayout>
  )
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <AlertTriangle className="w-5 h-5 mt-0.5 text-amber-700 shrink-0" aria-hidden />
      <p className="text-sm sm:text-[15px] text-amber-900">{children}</p>
    </div>
  )
}
