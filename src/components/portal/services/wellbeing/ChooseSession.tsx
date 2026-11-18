"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlarmClock, CalendarDays, CalendarX, ClipboardCheck, Clock, MapPin, MapPinOff, Tag, User } from "lucide-react"
import { ActionButtonContent, actionButtonClass } from "@/components/portal/appointments/shared"
import { formatClinicAddress } from "@/components/portal/clinics/BranchList"
import { EmptyState, ErrorState, IconBadge, LoadingCards, PageContainer, PageHeader, TONES, type Tone } from "@/components/portal/ui"
import { useAvailability, useClinic, useClinicAvailability } from "@/hooks/useAppointments"
import type { Resource } from "@/hooks/useResource"
import { feeLabel, useWellbeingPractitioners, useWellbeingService } from "@/hooks/useWellbeingSession"
import { formatDateTile, formatShortDate, formatTime, groupOpenSlots } from "@/lib/appointments"
import { cn } from "@/lib/utils"
import { WELLBEING_SERVICES, WELLBEING_SPECIALTY, wellbeingPath, type WellbeingServiceId } from "@/lib/wellbeing"
import type { AvailabilitySlot } from "@/services/appointment.service"

const LEGEND = "mb-2.5 text-[17px] sm:text-lg font-bold text-slate-900"
const PICKER_TILE =
  "flex flex-col items-center justify-center rounded-xl transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#0062F5] peer-focus-visible:ring-offset-2"

const tileState = (selected: boolean) =>
  selected ? "bg-[#0062F5] text-white shadow-sm shadow-blue-600/20" : "bg-[#EAF2FF] text-slate-900 hover:bg-blue-100"

type SessionSlot = AvailabilitySlot & { providerName?: string }

/**
 * Choose a time. Online, the practitioner is chosen first and these are their online times. In
 * person (`clinicId`), these are the branch's open wellbeing times, each with the practitioner there.
 */
export function ChooseSession({ serviceId, practitionerId, clinicId }: { serviceId: WellbeingServiceId; practitionerId?: string; clinicId?: string }) {
  const router = useRouter()
  const inPerson = Boolean(clinicId)
  const service = WELLBEING_SERVICES[serviceId]
  const pricing = useWellbeingService(serviceId)
  const practitioners = useWellbeingPractitioners()
  const onlineTimes = useAvailability(inPerson ? null : (practitionerId ?? null))
  const branchTimes = useClinicAvailability(clinicId ?? null, WELLBEING_SPECIALTY)
  const clinic = useClinic(clinicId ?? null)
  const availability: Resource<SessionSlot[]> = inPerson ? branchTimes : onlineTimes
  const [chosenDay, setChosenDay] = useState<string | null>(null)
  const [chosenSlotId, setChosenSlotId] = useState<string | null>(null)

  const practitioner = practitioners.data?.find((option) => option.id === practitionerId)
  const days = useMemo(() => {
    if (!availability.data) return []
    if (!inPerson) return groupOpenSlots(availability.data.filter((slot) => !slot.clinicId), "")
    // Several practitioners can be free at once at a branch, so each time is offered once
    const seen = new Set<string>()
    return groupOpenSlots(availability.data.filter((slot) => !seen.has(slot.startsAt) && Boolean(seen.add(slot.startsAt))), "")
  }, [availability.data, inPerson])
  const activeDay = days.find((day) => day.key === chosenDay) ?? days[0]
  const chosenSlot = activeDay?.slots.find((slot) => slot.id === chosenSlotId) ?? null

  if (inPerson && clinic.error) {
    return (
      <PageContainer narrow>
        <PageHeader title="Choose wellbeing session" />
        <EmptyState
          icon={MapPinOff}
          title="This branch isn't taking bookings"
          description="Please choose another branch near you."
          action={
            <Link href={wellbeingPath(serviceId, "branch")} className="text-sm font-semibold text-[#0062F5] hover:underline">
              Choose a branch
            </Link>
          }
        />
      </PageContainer>
    )
  }

  if (!inPerson && (!practitionerId || (practitioners.data && !practitioner))) {
    return (
      <PageContainer narrow>
        <PageHeader title="Choose wellbeing session" />
        <EmptyState
          icon={CalendarX}
          title="Choose a practitioner first"
          description="Pick who you would like your session with, then choose a time."
          action={
            <Link href={wellbeingPath(serviceId, "practitioner")} className="text-sm font-semibold text-[#0062F5] hover:underline">
              Choose a practitioner
            </Link>
          }
        />
      </PageContainer>
    )
  }

  const summary: { icon: typeof Clock; tone: Tone; className?: string; label: string }[] = chosenSlot
    ? [
        { icon: CalendarDays, tone: "green", className: "bg-white", label: formatShortDate(chosenSlot.startsAt) },
        { icon: Clock, tone: "blue", label: `${formatTime(chosenSlot.startsAt)} UK time` },
        { icon: AlarmClock, tone: "green", label: `${chosenSlot.durationMinutes} minutes` },
        ...(inPerson && chosenSlot.providerName ? [{ icon: User, tone: "blue" as Tone, label: chosenSlot.providerName }] : []),
        ...(inPerson && clinic.data ? [{ icon: MapPin, tone: "green" as Tone, className: "bg-white", label: clinic.data.name }] : []),
        { icon: Tag, tone: "blue", label: feeLabel(pricing) },
      ]
    : []

  const handleReview = () => {
    if (!chosenSlot) return
    router.push(
      inPerson
        ? wellbeingPath(serviceId, "branchReview", { clinic: clinicId, practitioner: chosenSlot.providerId, slot: chosenSlot.id })
        : wellbeingPath(serviceId, "review", { practitioner: practitionerId, slot: chosenSlot.id })
    )
  }

  const subtitle = inPerson ? (clinic.data ? `${clinic.data.name} · ${formatClinicAddress(clinic.data)}` : null) : (practitioner?.displayName ?? null)

  return (
    <PageContainer narrow className="space-y-5 sm:space-y-5">
      <PageHeader
        title="Choose wellbeing session"
        description={inPerson ? "Book an in-person session at this branch." : "Book a session with one of our wellbeing practitioners."}
      />

      <div className={cn("border rounded-2xl p-3.5 flex items-center gap-3 sm:gap-3.5", TONES.green.card)}>
        <IconBadge icon={service.icon} tone="green" variant="tinted" className="sm:w-[50px] sm:h-[50px]" />
        <div className="min-w-0">
          <p className="text-base sm:text-lg font-bold text-slate-900 leading-snug">{service.title}</p>
          {subtitle && <p className="text-sm text-slate-500 leading-snug">{subtitle}</p>}
        </div>
      </div>

      {availability.isLoading && <LoadingCards count={2} label="Loading available times" />}
      {availability.error && <ErrorState message={availability.error} onRetry={availability.reload} />}

      {availability.data && days.length === 0 && (
        <EmptyState
          icon={CalendarX}
          title="No times available"
          description={
            inPerson
              ? "This branch has no open wellbeing sessions right now. Please try another branch, book online, or check again soon."
              : "This practitioner has no open sessions right now. Please try another practitioner or check again soon."
          }
          action={
            <Link href={wellbeingPath(serviceId, inPerson ? "branch" : "practitioner")} className="text-sm font-semibold text-[#0062F5] hover:underline">
              {inPerson ? "Choose another branch" : "Choose another practitioner"}
            </Link>
          }
        />
      )}

      {activeDay && (
        <>
          <fieldset>
            <legend className={LEGEND}>Select a date</legend>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {days.map((day) => {
                const tile = formatDateTile(day.slots[0].startsAt)
                const selected = day.key === activeDay.key
                return (
                  <label key={day.key} className="cursor-pointer">
                    <input
                      type="radio"
                      name="session-day"
                      value={day.key}
                      checked={selected}
                      onChange={() => {
                        setChosenDay(day.key)
                        setChosenSlotId(null)
                      }}
                      className="peer sr-only"
                    />
                    <span className={cn(PICKER_TILE, "py-3 sm:py-4", tileState(selected))}>
                      <span className={cn("text-xs sm:text-sm", selected ? "text-white/90" : "text-slate-600")}>{tile.weekday}</span>
                      <span className="text-xl sm:text-2xl font-bold leading-tight">{tile.day}</span>
                      <span className={cn("text-xs sm:text-[13px]", selected ? "text-white/90" : "text-slate-500")}>
                        {tile.month} {day.key.slice(0, 4)}
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className={LEGEND}>Select a time</legend>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {activeDay.slots.map((slot) => {
                const selected = slot.id === chosenSlot?.id
                return (
                  <label key={slot.id} className="cursor-pointer">
                    <input
                      type="radio"
                      name="session-time"
                      value={slot.id}
                      checked={selected}
                      onChange={() => setChosenSlotId(slot.id)}
                      className="peer sr-only"
                    />
                    <span className={cn(PICKER_TILE, "py-3.5 text-[15px] sm:text-base font-semibold", tileState(selected))}>{formatTime(slot.startsAt)}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        </>
      )}

      {chosenSlot && (
        <section aria-live="polite" aria-labelledby="selected-session" className={cn("border rounded-2xl p-4", TONES.green.card)}>
          <h2 id="selected-session" className="text-[15px] sm:text-base font-bold text-slate-900">
            Your selected session
          </h2>
          <ul className="mt-3 space-y-2.5">
            {summary.map(({ icon, tone, className, label }) => (
              <li key={label} className="flex items-center gap-3">
                <IconBadge icon={icon} tone={tone} className={cn("w-8 h-8 rounded-lg", className)} />
                <span className="text-[15px] sm:text-base font-semibold text-slate-900">{label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {activeDay && (
        <div className="pt-3 sm:pt-5">
          <button type="button" onClick={handleReview} disabled={!chosenSlot} className={actionButtonClass("primary")}>
            <ActionButtonContent icon={ClipboardCheck} align="group">
              {chosenSlot ? "Review session" : "Choose a time to continue"}
            </ActionButtonContent>
          </button>
        </div>
      )}
    </PageContainer>
  )
}
