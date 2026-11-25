"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlarmClock, CalendarDays, CalendarPlus, CalendarX, Clock, FileText, MapPin, Monitor, User, Video } from "lucide-react"
import { ActionButtonContent, actionButtonClass } from "@/components/portal/appointments/shared"
import { formatClinicAddress } from "@/components/portal/clinics/BranchList"
import { StripeNotice, goToPayment } from "@/components/portal/appointments/PayForBooking"
import { EmptyState, ErrorState, IconBadge, LoadingCards, PageContainer, PageHeader, TONES } from "@/components/portal/ui"
import { useAvailability, useClinic } from "@/hooks/useAppointments"
import { feeLabel, useWellbeingPractitioners, useWellbeingService } from "@/hooks/useWellbeingSession"
import { getApiErrorMessage, type ApiError } from "@/lib/api-client"
import { formatShortDate, formatTime } from "@/lib/appointments"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { WELLBEING_SERVICES, wellbeingPath, wellbeingSessionPath, type WellbeingServiceId } from "@/lib/wellbeing"
import { appointmentService } from "@/services/appointment.service"

const CARD = cn("border rounded-2xl p-4", TONES.blue.card)
const CARD_HEADING = "text-[17px] sm:text-lg font-bold text-slate-900"

/** Errors that mean the time chosen can't be booked, so the patient goes back to choose another */
const SLOT_ERRORS = new Set(["SLOT_UNAVAILABLE", "SLOT_IN_PAST", "SLOT_PROVIDER_MISMATCH", "SLOT_CLINIC_MISMATCH"])

/** Review and book. With `clinicId` the session is in person at that branch; otherwise it's online. */
export function ReviewBooking({
  serviceId,
  practitionerId,
  slotId,
  clinicId,
}: {
  serviceId: WellbeingServiceId
  practitionerId?: string
  slotId?: string
  clinicId?: string
}) {
  const router = useRouter()
  const inPerson = Boolean(clinicId)
  const service = WELLBEING_SERVICES[serviceId]
  const pricing = useWellbeingService(serviceId)
  const practitioners = useWellbeingPractitioners(inPerson)
  const availability = useAvailability(practitionerId ?? null, clinicId ?? null)
  const clinic = useClinic(clinicId ?? null)
  const [goal, setGoal] = useState("")
  const [hasReviewed, setHasReviewed] = useState(false)
  const [isBooking, setIsBooking] = useState(false)
  const [bookError, setBookError] = useState<string | null>(null)
  const [slotTaken, setSlotTaken] = useState(false)

  const practitioner = practitioners.data?.find((option) => option.id === practitionerId)
  const slot = availability.data?.find((option) => option.id === slotId)
  // Judged against when the times loaded; the API refuses a time that has passed since
  const atRightPlace = slot && (inPerson ? slot.clinicId === clinicId : !slot.clinicId)
  const isOpen = slot && atRightPlace && !slot.isBooked && new Date(slot.startsAt).getTime() > (availability.loadedAt ?? 0)
  const isLoading = availability.isLoading || practitioners.isLoading || pricing.isLoading || clinic.isLoading

  if (isLoading) {
    return (
      <PageContainer narrow className="space-y-5 sm:space-y-5">
        <PageHeader title="Review wellbeing booking" />
        <LoadingCards count={2} label="Loading your session" />
      </PageContainer>
    )
  }

  const loadError = availability.error ?? practitioners.error ?? pricing.error ?? clinic.error
  if (loadError) {
    return (
      <PageContainer narrow className="space-y-5 sm:space-y-5">
        <PageHeader title="Review wellbeing booking" />
        <ErrorState
          message={loadError}
          onRetry={() => {
            availability.reload()
            practitioners.reload()
            pricing.reload()
            if (clinic.error) clinic.reload()
          }}
        />
      </PageContainer>
    )
  }

  const chooseAgainHref = inPerson
    ? wellbeingPath(serviceId, "branchSession", { clinic: clinicId })
    : practitionerId
      ? wellbeingPath(serviceId, "session", { practitioner: practitionerId })
      : wellbeingPath(serviceId, "practitioner")

  if (!practitionerId || !practitioner || !slot || !isOpen || slotTaken || !pricing.service || (inPerson && !clinic.data)) {
    return (
      <PageContainer narrow>
        <PageHeader title="Review wellbeing booking" />
        <EmptyState
          icon={CalendarX}
          title={pricing.service ? "This session is no longer available" : "This session type can't be booked online at the moment"}
          description={pricing.service ? "Please choose another date and time." : "Please message the wellbeing team and they will help you book."}
          action={
            <Link href={chooseAgainHref} className="text-sm font-semibold text-[#0062F5] hover:underline">
              Choose a session
            </Link>
          }
        />
      </PageContainer>
    )
  }

  const fee = feeLabel(pricing)
  const clinicalServiceId = pricing.service.id

  const handleBook = async () => {
    setBookError(null)
    setIsBooking(true)
    let appointmentId: string
    try {
      const booked = await appointmentService.bookAppointment({
        providerId: practitioner.id,
        clinicalServiceId,
        availabilitySlotId: slot.id,
        consultationMode: inPerson ? "in_person" : "video",
        ...(inPerson && clinicId && { clinicId }),
        presentingConcern: goal.trim() || undefined,
        fundingRoute: "pay_per_visit",
        serviceCategory: "wellbeing",
        intake: goal.trim() ? { reason: `${service.title}: ${goal.trim()}` } : undefined,
      })
      appointmentId = booked.id
    } catch (cause) {
      // Taken while the patient was on this page, so they go back to choose a time that's still open
      if (SLOT_ERRORS.has((cause as ApiError).code ?? "")) setSlotTaken(true)
      else setBookError(getApiErrorMessage(cause, "We couldn't book this session. Please try again."))
      setIsBooking(false)
      return
    }

    // The booking holds the time; paying on Stripe's page confirms it. Leaving Stripe without paying
    // returns the patient to the session's page, where they can pay again.
    try {
      const outcome = await goToPayment(appointmentId, {
        successPath: wellbeingSessionPath(appointmentId, "confirmed"),
        cancelPath: `${wellbeingSessionPath(appointmentId)}?payment=cancelled`,
      })
      if (outcome === "confirmed") router.push(wellbeingSessionPath(appointmentId, "confirmed"))
    } catch {
      // The booking is made but payment couldn't start: its page offers "Pay to confirm"
      router.push(`${wellbeingSessionPath(appointmentId)}?payment=failed`)
    }
  }

  const sessionDetails = [
    { icon: User, label: practitioner.displayName },
    { icon: CalendarDays, label: formatShortDate(slot.startsAt) },
    { icon: Clock, label: `${formatTime(slot.startsAt)} UK time` },
    { icon: inPerson ? AlarmClock : Video, label: `${slot.durationMinutes} minutes` },
    inPerson && clinic.data
      ? { icon: MapPin, label: `In person · ${clinic.data.name}, ${formatClinicAddress(clinic.data)}` }
      : { icon: Monitor, label: "Online video session" },
  ]

  return (
    <PageContainer narrow className="space-y-5 sm:space-y-5">
      <PageHeader title="Review wellbeing booking" description="Please check the details below before confirming your booking." />

      <div className={cn(CARD, "flex items-start gap-3 sm:gap-3.5")}>
        <IconBadge icon={service.icon} tone="green" variant="tinted" size="lg" className="sm:w-16 sm:h-16 text-emerald-700" />
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">{service.title}</h2>
          <ul className="mt-1.5 space-y-1.5">
            {sessionDetails.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm sm:text-[15px] text-slate-600">
                <Icon className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className={CARD}>
        <label htmlFor="booking-goal" className={CARD_HEADING}>
          Your goal <span className="text-sm font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id="booking-goal"
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          maxLength={200}
          placeholder="What would you like to work on?"
          className="mt-2 block w-full h-[76px] sm:h-[54px] resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-3.5 text-[15px] leading-snug text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-[#0062F5] focus:ring-2 focus:ring-blue-100"
        />
      </section>

      <section aria-labelledby="booking-payment" className={CARD}>
        <h2 id="booking-payment" className={CARD_HEADING}>
          Payment
        </h2>
        <div className="mt-1.5 pb-2.5 border-b border-[#DCE8FB] flex items-center justify-between gap-4 text-[15px] text-slate-700">
          <span>Payment route</span>
          <span className="font-semibold text-slate-900">Pay per visit</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-4">
          <span className="text-[17px] font-bold text-slate-900">Total</span>
          <span className="text-2xl font-bold text-slate-900">{fee}</span>
        </div>
      </section>

      <Link href={ROUTES.PORTAL.CANCELLATION_TERMS} className={actionButtonClass("soft", "text-[#0062F5] text-[15px] sm:text-base")}>
        <ActionButtonContent icon={FileText} align="start">
          Session and cancellation terms
        </ActionButtonContent>
      </Link>

      <label className="flex items-center gap-2.5 cursor-pointer text-sm sm:text-[15px] text-slate-700">
        <input
          type="checkbox"
          checked={hasReviewed}
          onChange={(event) => setHasReviewed(event.target.checked)}
          className="w-5 h-5 shrink-0 rounded accent-[#0062F5] cursor-pointer"
        />
        I have reviewed the details and terms.
      </label>

      <StripeNotice />

      {bookError && <ErrorState message={bookError} />}

      <button type="button" onClick={handleBook} disabled={!hasReviewed || isBooking} className={actionButtonClass("primary", "justify-center gap-2")}>
        <CalendarPlus className="w-5 h-5 shrink-0" aria-hidden />
        {isBooking ? "Opening secure payment…" : fee ? `Pay ${fee} and book` : "Pay and book"}
      </button>
    </PageContainer>
  )
}
