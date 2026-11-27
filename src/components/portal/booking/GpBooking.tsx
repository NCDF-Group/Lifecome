"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { CalendarX, ChevronRight, ExternalLink, Info, MapPin, UserRoundX } from "lucide-react"
import { SummaryList, actionButtonClass, appointmentPath } from "@/components/portal/appointments/shared"
import { BranchList, clinicMapsHref, formatClinicAddress } from "@/components/portal/clinics/BranchList"
import { StripeNotice, goToPayment } from "@/components/portal/appointments/PayForBooking"
import { Notice } from "@/components/portal/messages/shared"
import { ServiceChecklist } from "@/components/portal/services/shared"
import { Avatar, EmptyState, ErrorState, FOCUS_RING, LoadingCards, PageContainer } from "@/components/portal/ui"
import { useAvailability, useClinicAvailability, useClinicalServices, useClinics, useOnlineProviders } from "@/hooks/useAppointments"
import type { Resource } from "@/hooks/useResource"
import { getApiErrorMessage, type ApiError } from "@/lib/api-client"
import { MODE_LABELS, formatDateTile, formatFee, formatLongDate, formatTime, groupOpenSlots, toUkDayKey } from "@/lib/appointments"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import {
  appointmentService,
  type AvailabilitySlot,
  type ClinicalService,
  type CreateAppointmentInput,
  type OperatingClinic,
} from "@/services/appointment.service"
import type { Doctor } from "@/types"
import { CheckboxField, FIELD, FIELD_LABEL, RadioCard, SelectField, StepLayout, optionState } from "./shared"

/** GP appointments are booked online (by video) or in person at one of our clinics */
export type BookingMode = "online" | "clinic"

const MODES = {
  online: { path: ROUTES.PORTAL.BOOK_ONLINE_GP, service: "Online GP", appointments: "Online GP appointments", consultationMode: "video" },
  clinic: { path: ROUTES.PORTAL.BOOK_CLINIC_GP, service: "In-clinic GP", appointments: "In-clinic GP appointments", consultationMode: "in_person" },
} as const

const COUNTRY_UK = "United Kingdom"
const PAYMENT_ROUTE = "Pay as you go"
/** The chosen service's self-pay fee, from the backend's catalogue */
const serviceFee = (service: ClinicalService | undefined) => (service ? formatFee({ feeMinor: service.basePriceKobo, currency: "GBP" }) : null)
const CONTINUE_BUTTON = actionButtonClass("primary", "justify-center")
const OUTLINE_BUTTON = actionButtonClass("outline", "justify-center border-blue-200")
const TEXT_LINK = cn("inline-block rounded-lg px-3 py-2 text-sm sm:text-[15px] font-medium text-[#0062F5] hover:underline cursor-pointer", FOCUS_RING)
const TILE_FOCUS = "peer-focus-visible:ring-2 peer-focus-visible:ring-[#0062F5] peer-focus-visible:ring-offset-2"
const ROW_BUTTON = cn("group w-full flex items-center gap-3 sm:gap-4 rounded-2xl text-left cursor-pointer", FOCUS_RING)

const WHO_OPTIONS = [
  { value: "self", label: "Myself · age 18 or over" },
  { value: "other", label: "Someone else or a child" },
]
const WHERE_OPTIONS = [
  { value: "uk", label: COUNTRY_UK },
  { value: "elsewhere", label: "Somewhere else" },
]
const DURATION_OPTIONS = ["Less than a week", "1 to 4 weeks", "1 to 6 months", "More than 6 months"].map((value) => ({ value, label: value }))
const CLINIC_CHECKLIST = ["Bring photo identification", "Bring a list of current medicines", "Arrive before your appointment time"]

// The catalogue has no separate medication review or menopause service, so those are booked as a
// GP consultation, with the reason going to the clinician in the intake
const REASONS = [
  { id: "general", title: "General consultation", description: "Discuss a health concern", serviceCode: "gp-consultation", specialty: "General Practitioner", category: "gp" },
  { id: "medication", title: "Medication review", description: "Discuss current medication", serviceCode: "gp-consultation", specialty: "General Practitioner", category: "gp" },
  { id: "follow-up", title: "Follow-up appointment", description: "Continue an existing conversation", serviceCode: "follow-up", specialty: "General Practitioner", category: "gp" },
  { id: "menopause", title: "Menopause Care", description: "Support with menopause symptoms", serviceCode: "gp-consultation", specialty: "Women's Health", category: "menopause" },
] as const

type Reason = (typeof REASONS)[number]
/** In a clinic, the time comes with whichever clinician is free then */
type ChosenSlot = AvailabilitySlot & { providerName?: string }

interface BookingForm {
  who: string
  where: string
  understood: boolean
  reason: Reason
  /** Online: the GP chosen. In-clinic bookings choose a clinic and time instead. */
  provider: Doctor | null
  clinic: OperatingClinic | null
  day: string | null
  slot: ChosenSlot | null
  /** Null until edited, so it can follow whichever reason was chosen. */
  discuss: string | null
  medicines: string
  accessNeeds: string
  duration: string
  sharingAgreed: boolean
  termsAgreed: boolean
}

const INITIAL_FORM: BookingForm = {
  who: "self",
  where: "uk",
  understood: false,
  reason: REASONS[0],
  provider: null,
  clinic: null,
  day: null,
  slot: null,
  discuss: null,
  medicines: "",
  accessNeeds: "",
  duration: DURATION_OPTIONS[0].value,
  sharingAgreed: false,
  termsAgreed: false,
}

const PAYMENT_STEP = 7

/** The form, kept while the patient is on Stripe's page so it's all still there if they come back without paying */
const draftKey = (mode: BookingMode) => `lifecome:gp-booking:${mode}`

function saveDraft(mode: BookingMode, form: BookingForm) {
  try {
    sessionStorage.setItem(draftKey(mode), JSON.stringify({ ...form, reason: form.reason.id }))
  } catch {
    // Storage can be blocked; the patient then starts the form again
  }
}

function takeDraft(mode: BookingMode): BookingForm | null {
  try {
    const raw = sessionStorage.getItem(draftKey(mode))
    sessionStorage.removeItem(draftKey(mode))
    if (!raw) return null
    const saved = JSON.parse(raw) as Omit<BookingForm, "reason"> & { reason: string }
    const reason = REASONS.find((option) => option.id === saved.reason)
    return reason ? { ...INITIAL_FORM, ...saved, reason } : null
  } catch {
    return null
  }
}

const getDiscussion = (form: BookingForm) => form.discuss ?? form.reason.title
const canPassEligibility = (form: BookingForm) => form.who === "self" && form.where === "uk" && form.understood

/** A step can only be opened once the ones before it are complete, e.g. after a refresh clears the form. */
function getFurthestStep(form: BookingForm, mode: BookingMode) {
  if (!canPassEligibility(form)) return 1
  if (mode === "clinic" ? !form.clinic : !form.provider) return 3
  if (!form.slot) return 4
  if (!getDiscussion(form).trim() || !form.sharingAgreed) return 5
  if (!form.termsAgreed) return 6
  return PAYMENT_STEP
}

interface StepProps {
  mode: BookingMode
  form: BookingForm
  update: (changes: Partial<BookingForm>) => void
  goTo: (step: number) => void
  stepPath: (step: number) => string
}

function BeforeYouBook({ mode, form, update, goTo }: StepProps) {
  const { appointments } = MODES[mode]
  return (
    <StepLayout step={1} backHref={ROUTES.PORTAL.BOOK} title="Before you book" description="A few details to guide you to the right appointment.">
      <SelectField id="booking-who" label="Who is the appointment for?" value={form.who} options={WHO_OPTIONS} onChange={(who) => update({ who })} />
      <SelectField id="booking-where" label="Where will you be?" value={form.where} options={WHERE_OPTIONS} onChange={(where) => update({ where })} />
      <CheckboxField checked={form.understood} onChange={(understood) => update({ understood })}>
        I understand this is a routine appointment and not emergency care.
      </CheckboxField>
      <Notice icon={Info}>
        {form.who !== "self"
          ? `${appointments} can only be booked for yourself at the moment.`
          : form.where !== "uk"
            ? `${appointments} are only available in the ${COUNTRY_UK} at the moment.`
            : `${appointments} are for adults in the ${COUNTRY_UK}.`}
      </Notice>
      <button type="button" onClick={() => goTo(2)} disabled={!canPassEligibility(form)} className={CONTINUE_BUTTON}>
        Continue
      </button>
      <div className="text-center">
        <Link href={ROUTES.PORTAL.URGENT_HELP} className={TEXT_LINK}>
          I need urgent help
        </Link>
      </div>
    </StepLayout>
  )
}

function WhatCanWeHelpWith({
  mode,
  form,
  update,
  goTo,
  stepPath,
  services,
  servicesError,
  reloadServices,
}: StepProps & { services: ClinicalService[] | null; servicesError: string | null; reloadServices: () => void }) {
  const isUnavailable = services !== null && !services.some((service) => service.code === form.reason.serviceCode && service.isActive)
  return (
    <StepLayout step={2} backHref={stepPath(1)} onBack={() => goTo(1)} title="What can we help with?" description="Choose the closest match. You can tell your GP more before the appointment.">
      <div role="radiogroup" aria-label="What can we help with?" className="space-y-3">
        {REASONS.map((reason) => (
          <RadioCard
            key={reason.id}
            name="booking-reason"
            title={reason.title}
            description={reason.description}
            checked={form.reason.id === reason.id}
            // A different specialty means different clinicians, so any clinician or time chosen is cleared
            onChange={() => update(reason.specialty === form.reason.specialty ? { reason } : { reason, provider: null, day: null, slot: null })}
          />
        ))}
      </div>
      {servicesError && <ErrorState message={servicesError} onRetry={reloadServices} />}
      {isUnavailable && (
        <Notice icon={Info}>
          This appointment type can&apos;t be booked {mode === "clinic" ? "in a clinic" : "online"} at the moment. Please choose another or message your GP team.
        </Notice>
      )}
      <button type="button" onClick={() => goTo(3)} disabled={!services || isUnavailable} className={CONTINUE_BUTTON}>
        Continue
      </button>
    </StepLayout>
  )
}

// ─── Online: choose a GP ─────────────────────────────────────────────────────

function ChooseGp({ form, update, goTo, stepPath }: StepProps) {
  const providers = useOnlineProviders(form.reason.specialty)
  const [isFinding, setIsFinding] = useState(false)
  const [findError, setFindError] = useState<string | null>(null)

  const choose = (provider: Doctor) => {
    // Times belong to one clinician, so a time chosen with someone else can't carry over
    update(provider.id === form.provider?.id ? {} : { provider, day: null, slot: null })
    goTo(4)
  }

  const chooseFirstAvailable = async () => {
    setFindError(null)
    setIsFinding(true)
    try {
      const options = await Promise.all(
        (providers.data ?? []).map(async (provider) => {
          const [firstDay] = groupOpenSlots(await appointmentService.getAvailability(provider.id), "")
          return { provider, slot: firstDay?.slots[0] }
        })
      )
      const first = options
        .filter((option): option is { provider: Doctor; slot: AvailabilitySlot } => Boolean(option.slot))
        .sort((a, b) => new Date(a.slot.startsAt).getTime() - new Date(b.slot.startsAt).getTime())[0]
      if (!first) {
        setFindError("There are no online appointments available right now. Please check again later.")
        setIsFinding(false)
        return
      }
      update({ provider: first.provider, slot: first.slot, day: toUkDayKey(first.slot.startsAt) })
      goTo(4)
    } catch (cause) {
      setFindError(getApiErrorMessage(cause, "We couldn't find the first available time. Please try again."))
      setIsFinding(false)
    }
  }

  return (
    <StepLayout step={3} backHref={stepPath(2)} onBack={() => goTo(2)} title="Choose your GP" description="Find the right person for your appointment.">
      {providers.isLoading && <LoadingCards label="Loading clinicians" />}
      {providers.error && <ErrorState message={providers.error} onRetry={providers.reload} />}
      {providers.data?.length === 0 && (
        <EmptyState icon={UserRoundX} title="No clinicians available" description="There are no clinicians offering online appointments for this right now. Please check again later." />
      )}
      {providers.data && providers.data.length > 0 && (
        <>
          <ul>
            {providers.data.map((provider) => (
              <li key={provider.id}>
                <button type="button" onClick={() => choose(provider)} className={ROW_BUTTON}>
                  <Avatar name={provider.displayName} tone="blue" className="w-[60px] h-[60px] text-xl underline" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-base sm:text-[17px] font-semibold text-[#0062F5] leading-snug underline">{provider.displayName}</span>
                    <span className="block text-sm sm:text-[15px] text-slate-500 leading-snug mt-1 underline">
                      {provider.specialty} · {provider.consultationModes.includes("in_person") ? "online and in-clinic" : "online"}
                    </span>
                  </span>
                  <ChevronRight className="w-6 h-6 shrink-0 text-[#0062F5] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          {findError && <ErrorState message={findError} />}
          <button type="button" onClick={chooseFirstAvailable} disabled={isFinding} className={OUTLINE_BUTTON}>
            {isFinding ? "Finding a time…" : "Choose first available"}
          </button>
        </>
      )}
    </StepLayout>
  )
}

// ─── In-clinic: choose a clinic ──────────────────────────────────────────────

const clinicPath = (stepPath: StepProps["stepPath"], clinicId: string) => `${stepPath(3)}&clinic=${encodeURIComponent(clinicId)}`

function ChooseClinic(props: StepProps) {
  const { form, update, goTo, stepPath } = props
  const clinics = useClinics()
  const viewingId = useSearchParams().get("clinic")
  const viewing = viewingId ? clinics.data?.find((clinic) => clinic.id === viewingId) : undefined

  const open = (clinic: OperatingClinic) => {
    window.history.pushState(null, "", clinicPath(stepPath, clinic.id))
    window.scrollTo(0, 0)
  }

  if (viewing) {
    return (
      <ClinicDetails
        {...props}
        clinic={viewing}
        onChoose={() => {
          // Times belong to one clinic, so a time chosen somewhere else can't carry over
          update(viewing.id === form.clinic?.id ? {} : { clinic: viewing, day: null, slot: null })
          goTo(4)
        }}
      />
    )
  }

  return (
    <StepLayout step={3} backHref={stepPath(2)} onBack={() => goTo(2)} title="Choose a clinic" description="See a GP in person at one of our branches.">
      <BranchList
        onSelect={open}
        emptyDescription="There are no branches taking bookings right now. You can book an online GP appointment instead."
        emptyAction={
          <Link href={MODES.online.path} className={actionButtonClass("primary", "justify-center px-5")}>
            Book online instead
          </Link>
        }
      />
    </StepLayout>
  )
}

/** The clinic's address, access and what to bring, before choosing a time there */
function ClinicDetails({ clinic, goTo, stepPath, onChoose }: StepProps & { clinic: OperatingClinic; onChoose: () => void }) {
  const mapsHref = clinicMapsHref(clinic)
  const rows = [
    { label: "Address", value: formatClinicAddress(clinic) },
    ...(clinic.openingHours ? [{ label: "Opening hours", value: clinic.openingHours }] : []),
    ...(clinic.accessibilityDetails ? [{ label: "Access", value: clinic.accessibilityDetails }] : []),
    ...(clinic.phone
      ? [
          {
            label: "Phone",
            value: (
              <a href={`tel:${clinic.phone.replace(/\s+/g, "")}`} className="text-[#0062F5] hover:underline">
                {clinic.phone}
              </a>
            ),
          },
        ]
      : []),
    { label: "Appointment", value: "In-person GP consultation" },
  ]

  return (
    <StepLayout backHref={stepPath(3)} onBack={() => goTo(3)} title={clinic.name} description={`${clinic.city} · GP clinic`}>
      <a
        href={mapsHref}
        target="_blank"
        rel="noopener noreferrer"
        className={cn("relative block h-[150px] sm:h-[180px] overflow-hidden rounded-2xl bg-[#E9F2EC]", FOCUS_RING)}
      >
        {/* A simple street pattern behind the pin */}
        <span aria-hidden className="absolute -left-6 top-[38%] h-7 w-[130%] -rotate-[14deg] bg-white/80" />
        <span aria-hidden className="absolute left-[18%] -top-6 h-[140%] w-6 rotate-[24deg] bg-white/80" />
        <span aria-hidden className="absolute right-[22%] -top-6 h-[140%] w-5 -rotate-[32deg] bg-white/70" />
        <MapPin aria-hidden className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-[70%] text-[#0062F5]" strokeWidth={2.25} />
        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md bg-white/95 px-2.5 py-1 text-xs sm:text-[13px] font-medium text-slate-700 shadow-sm">
          Open in Google Maps
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </span>
      </a>

      <SummaryList rows={rows} />

      <ServiceChecklist items={CLINIC_CHECKLIST} label="Before your appointment" />

      {(clinic.directions || clinic.arrivalInstructions) && (
        <section aria-labelledby="clinic-getting-there" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <h2 id="clinic-getting-there" className="text-base sm:text-[17px] font-bold text-slate-900">
            Getting there
          </h2>
          {clinic.directions && <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">{clinic.directions}</p>}
          {clinic.arrivalInstructions && <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">{clinic.arrivalInstructions}</p>}
        </section>
      )}

      <button type="button" onClick={onChoose} className={CONTINUE_BUTTON}>
        Choose a clinic appointment
      </button>
    </StepLayout>
  )
}

// ─── Choose a time ───────────────────────────────────────────────────────────

function OnlineTime(props: StepProps & { slotError: string | null }) {
  const availability = useAvailability(props.form.provider?.id ?? null)
  return (
    <ChooseTime
      {...props}
      availability={availability}
      description={`${props.form.provider?.displayName} · ${MODES.online.service}`}
      emptyDescription="This clinician has no open times right now. Please go back and choose someone else."
    />
  )
}

function ClinicTime(props: StepProps & { slotError: string | null }) {
  const availability = useClinicAvailability(props.form.clinic?.id ?? null, props.form.reason.specialty)
  // Several clinicians can be free at once, so each time is offered once, with the first of them
  const slots = useMemo(() => {
    const seen = new Set<string>()
    return availability.data?.filter((slot) => !seen.has(slot.startsAt) && Boolean(seen.add(slot.startsAt))) ?? null
  }, [availability.data])
  return (
    <ChooseTime
      {...props}
      availability={{ ...availability, data: slots }}
      description={`${props.form.clinic?.name} · ${MODES.clinic.service}`}
      emptyDescription="This clinic has no open times for this appointment right now. Please go back and choose another clinic, or check again later."
    />
  )
}

function ChooseTime<T extends ChosenSlot>({
  form,
  update,
  goTo,
  stepPath,
  slotError,
  availability,
  description,
  emptyDescription,
}: StepProps & { slotError: string | null; availability: Resource<T[]>; description: string; emptyDescription: string }) {
  const days = useMemo(() => (availability.data ? groupOpenSlots(availability.data, "") : []), [availability.data])
  const activeDay = days.find((day) => day.key === form.day) ?? days[0]

  return (
    <StepLayout step={4} backHref={stepPath(3)} onBack={() => goTo(3)} title="Choose your time" description={description}>
      {slotError && <ErrorState message={slotError} />}
      {availability.isLoading && <LoadingCards label="Loading available times" />}
      {availability.error && <ErrorState message={availability.error} onRetry={availability.reload} />}
      {availability.data && days.length === 0 && <EmptyState icon={CalendarX} title="No times available" description={emptyDescription} />}
      {activeDay && (
        <>
          <fieldset>
            <legend className={FIELD_LABEL}>Choose a date</legend>
            <div className="grid grid-cols-4 gap-2.5">
              {days.map((day) => {
                const tile = formatDateTile(day.slots[0].startsAt)
                const selected = day.key === activeDay.key
                return (
                  <label key={day.key} className="cursor-pointer">
                    <input type="radio" name="booking-day" value={day.key} checked={selected} onChange={() => update({ day: day.key, slot: null })} className="peer sr-only" />
                    <span className={cn("flex flex-col items-center gap-1.5 rounded-xl border py-4 transition-colors", TILE_FOCUS, optionState(selected))}>
                      <span className="text-sm">{tile.weekday}</span>
                      <span className="text-[28px] font-bold leading-none">{tile.day}</span>
                      <span className="text-sm">{tile.month}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend className={FIELD_LABEL}>Available times · UK time</legend>
            <div className="grid grid-cols-3 gap-2.5">
              {activeDay.slots.map((slot) => {
                const selected = slot.id === form.slot?.id
                return (
                  <label key={slot.id} className="cursor-pointer">
                    <input type="radio" name="booking-time" value={slot.id} checked={selected} onChange={() => update({ day: activeDay.key, slot })} className="peer sr-only" />
                    <span className={cn("flex items-center justify-center rounded-xl border py-3 text-sm sm:text-[15px] transition-colors", TILE_FOCUS, optionState(selected))}>
                      {formatTime(slot.startsAt)}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
          {form.slot?.providerName && (
            <p className="text-sm sm:text-[15px] text-slate-500" aria-live="polite">
              With {form.slot.providerName}
            </p>
          )}
          <button type="button" onClick={() => goTo(5)} disabled={!form.slot} className={CONTINUE_BUTTON}>
            {form.slot ? "Continue" : "Choose a time to continue"}
          </button>
        </>
      )}
    </StepLayout>
  )
}

// ─── Prepare, review and pay ─────────────────────────────────────────────────

function TextAreaField({ id, label, value, max, onChange }: { id: string; label: string; value: string; max: number; onChange: (value: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <textarea id={id} rows={4} maxLength={max} value={value} onChange={(event) => onChange(event.target.value)} className={cn(FIELD, "py-3 resize-y")} />
    </div>
  )
}

function HelpYourGpPrepare({ mode, form, update, goTo, stepPath }: StepProps) {
  const discussion = getDiscussion(form)
  return (
    <StepLayout step={5} backHref={stepPath(4)} onBack={() => goTo(4)} title="Help your GP prepare" description="This helps your GP get ready for your appointment.">
      <TextAreaField id="booking-discuss" label="What would you like to discuss?" value={discussion} max={1500} onChange={(discuss) => update({ discuss })} />
      <TextAreaField id="booking-medicines" label="Current medication or allergies (optional)" value={form.medicines} max={2000} onChange={(medicines) => update({ medicines })} />
      {mode === "clinic" && (
        <TextAreaField
          id="booking-access"
          label="Access or support needs at the clinic (optional)"
          value={form.accessNeeds}
          max={1000}
          onChange={(accessNeeds) => update({ accessNeeds })}
        />
      )}
      <SelectField id="booking-duration" label="How long has this been a concern?" value={form.duration} options={DURATION_OPTIONS} onChange={(duration) => update({ duration })} />
      <CheckboxField checked={form.sharingAgreed} onChange={(sharingAgreed) => update({ sharingAgreed })}>
        I agree to share this information with the care team for this appointment.
      </CheckboxField>
      <button type="button" onClick={() => goTo(6)} disabled={!discussion.trim() || !form.sharingAgreed} className={CONTINUE_BUTTON}>
        Continue
      </button>
    </StepLayout>
  )
}

function ReviewAppointment({ mode, form, update, goTo, stepPath, service }: StepProps & { service: ClinicalService | undefined }) {
  const startsAt = form.slot?.startsAt ?? ""
  const fee = serviceFee(service)
  const rows = [
    { label: "Service", value: MODES[mode].service },
    { label: "Clinician", value: form.provider?.displayName ?? form.slot?.providerName },
    { label: "Date", value: formatLongDate(startsAt) },
    { label: "Time", value: `${formatTime(startsAt)} · UK time` },
    { label: "Location", value: form.clinic ? `${form.clinic.name}, ${formatClinicAddress(form.clinic)}` : MODE_LABELS.video.location },
  ]

  return (
    <StepLayout step={6} backHref={stepPath(5)} onBack={() => goTo(5)} title="Review your appointment" description="Check the details and choose how to pay.">
      <SummaryList rows={rows} />
      <RadioCard name="booking-payment" title={PAYMENT_ROUTE} description={fee ?? "Fee shown before you pay"} checked onChange={() => {}} />
      <Notice icon={Info}>Self-pay consultation{fee ? `: ${fee}` : ""}. You&apos;ll pay by card on the next step to confirm your booking.</Notice>
      <CheckboxField checked={form.termsAgreed} onChange={(termsAgreed) => update({ termsAgreed })}>
        I have reviewed the appointment details and{" "}
        <Link href={ROUTES.PORTAL.CANCELLATION_TERMS} className="font-semibold text-[#0062F5] hover:underline">
          cancellation terms
        </Link>
        .
      </CheckboxField>
      <button type="button" onClick={() => goTo(PAYMENT_STEP)} disabled={!form.termsAgreed || !service} className={CONTINUE_BUTTON}>
        Continue
      </button>
      {/* INSURANCE PAUSED: uncomment to bring it back
      <div className="text-center">
        <Link href={`${ROUTES.PORTAL.PROFILE}/membership/insurance`} className={TEXT_LINK}>
          Check insurance cover
        </Link>
      </div>
      */}
    </StepLayout>
  )
}

function CompleteBooking({
  goTo,
  stepPath,
  service,
  onBook,
  isBooking,
  bookError,
  paymentCancelled,
}: StepProps & { service: ClinicalService | undefined; onBook: () => void; isBooking: boolean; bookError: string | null; paymentCancelled: boolean }) {
  const fee = serviceFee(service)
  return (
    <StepLayout backHref={stepPath(6)} onBack={() => goTo(6)} title="Complete your booking" description="Review your payment before confirming.">
      <SummaryList
        rows={[
          { label: "Consultation", value: fee ?? "…" },
          { label: "Payment route", value: PAYMENT_ROUTE },
          { label: "Total", value: fee ?? "…" },
        ]}
      />
      {paymentCancelled && <Notice icon={Info}>Your payment wasn&apos;t completed, so nothing has been charged and nothing is booked yet. You can pay now to book.</Notice>}
      <StripeNotice />
      {bookError && <ErrorState message={bookError} />}
      <button type="button" onClick={onBook} disabled={!service || isBooking} className={CONTINUE_BUTTON}>
        {isBooking ? "Opening secure payment…" : fee ? `Pay ${fee} and book` : "Pay and book"}
      </button>
    </StepLayout>
  )
}

/** Errors that mean the time chosen can't be booked, so the patient goes back to choose another */
const SLOT_ERRORS = new Set(["SLOT_UNAVAILABLE", "SLOT_CLINIC_MISMATCH", "SLOT_IN_PAST"])

export function GpBooking({ mode }: { mode: BookingMode }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestedStep = Number(searchParams.get("step")) || 1
  const services = useClinicalServices()
  // Other pages can open the booking on a reason, e.g. Menopause Care's "Book a review"
  const [form, setForm] = useState<BookingForm>(() => {
    const reason = REASONS.find((option) => option.id === searchParams.get("reason"))
    const discuss = searchParams.get("discuss")?.trim().slice(0, 1500)
    return { ...INITIAL_FORM, ...(reason && { reason }), ...(discuss && { discuss }) }
  })
  const [isBooking, setIsBooking] = useState(false)
  const [bookError, setBookError] = useState<string | null>(null)
  const [slotError, setSlotError] = useState<string | null>(null)
  // Back from Stripe without paying: the held booking is dropped and the form restored at the payment step
  const unpaidBooking = searchParams.get("payment") === "cancelled" ? searchParams.get("appointment") : null
  const [isRestoring, setIsRestoring] = useState(Boolean(unpaidBooking))
  const paymentCancelled = Boolean(unpaidBooking)

  const { path, consultationMode } = MODES[mode]
  const stepPath = (step: number) => `${path}?step=${step}`
  const update = (changes: Partial<BookingForm>) => setForm((current) => ({ ...current, ...changes }))
  // Steps change in the browser, as a failed trip to the server would reload the page and lose the form
  const goTo = (step: number) => {
    setBookError(null)
    setSlotError(null)
    window.history.pushState(null, "", stepPath(step))
    window.scrollTo(0, 0)
  }

  const step = Math.min(requestedStep, getFurthestStep(form, mode))
  const service = services.data?.find((option) => option.code === form.reason.serviceCode)
  const stepProps = { mode, form, update, goTo, stepPath }

  useEffect(() => {
    if (!unpaidBooking) return
    const draft = takeDraft(mode)
    // The form comes back once the hold is dropped, so "Pay and book" can hold the same time again
    appointmentService
      .abandonPayment(unpaidBooking)
      .catch(() => undefined)
      .finally(() => {
        if (draft) setForm(draft)
        setIsRestoring(false)
      })
  }, [unpaidBooking, mode])

  // Brings the URL back to the step shown, or finishing that step would skip ahead to the old one
  useEffect(() => {
    if (isRestoring) return
    if (requestedStep > step) window.history.replaceState(null, "", stepPath(step))
    // stepPath only changes with the mode, which a page never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedStep, step, isRestoring])

  const handleBook = async () => {
    if (!service || !form.slot) return
    setBookError(null)
    setIsBooking(true)
    const discussion = getDiscussion(form).trim()
    const input: CreateAppointmentInput = {
      providerId: form.slot.providerId,
      clinicalServiceId: service.id,
      availabilitySlotId: form.slot.id,
      consultationMode,
      ...(form.clinic && mode === "clinic" && { clinicId: form.clinic.id }),
      presentingConcern: discussion,
      fundingRoute: "pay_per_visit",
      serviceCategory: form.reason.category,
      intake: {
        reason: `${form.reason.title}: ${discussion}\nHow long: ${form.duration}`,
        medicinesAndAllergies: form.medicines.trim() || undefined,
        accessibilitySupport: (mode === "clinic" && form.accessNeeds.trim()) || undefined,
        patientLocation: COUNTRY_UK,
        understoodRemoteLimits: mode === "online" ? form.understood : undefined,
      },
    }

    let appointmentId: string
    try {
      appointmentId = (await appointmentService.bookAppointment(input)).id
    } catch (cause) {
      const message = getApiErrorMessage(cause, "We couldn't book this appointment. Please try again.")
      if (SLOT_ERRORS.has((cause as ApiError).code ?? "")) {
        // Taken while the patient was on this page, so they go back to choose a time that's still open
        setSlotError(message)
        update({ slot: null })
      } else {
        setBookError(message)
      }
      setIsBooking(false)
      return
    }

    // The booking only holds the time until it's paid for on Stripe's page. Leaving Stripe without
    // paying comes back to this step with the form as it was, and the hold is dropped.
    saveDraft(mode, form)
    try {
      const outcome = await goToPayment(appointmentId, {
        successPath: appointmentPath(appointmentId, "booked"),
        cancelPath: `${path}?step=${PAYMENT_STEP}&payment=cancelled&appointment=${encodeURIComponent(appointmentId)}`,
      })
      if (outcome === "confirmed") router.push(appointmentPath(appointmentId, "booked"))
    } catch (cause) {
      // Nothing was paid, so the hold is dropped and the patient can try again from here
      await appointmentService.abandonPayment(appointmentId).catch(() => undefined)
      setBookError(getApiErrorMessage(cause, "We couldn't open the payment page. Please try again."))
      setIsBooking(false)
    }
  }

  if (isRestoring) {
    return (
      <PageContainer narrow>
        <LoadingCards count={2} label="Getting your booking back" />
      </PageContainer>
    )
  }

  switch (step) {
    case 2:
      return <WhatCanWeHelpWith {...stepProps} services={services.data} servicesError={services.error} reloadServices={services.reload} />
    case 3:
      return mode === "clinic" ? <ChooseClinic {...stepProps} /> : <ChooseGp {...stepProps} />
    case 4:
      return mode === "clinic" ? <ClinicTime {...stepProps} slotError={slotError} /> : <OnlineTime {...stepProps} slotError={slotError} />
    case 5:
      return <HelpYourGpPrepare {...stepProps} />
    case 6:
      return <ReviewAppointment {...stepProps} service={service} />
    case PAYMENT_STEP:
      return (
        <CompleteBooking
          {...stepProps}
          service={service}
          onBook={handleBook}
          isBooking={isBooking}
          bookError={bookError}
          paymentCancelled={paymentCancelled}
        />
      )
    default:
      return <BeforeYouBook {...stepProps} />
  }
}
