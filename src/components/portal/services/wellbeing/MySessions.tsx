"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { CalendarDays, MessageSquareText, Sprout } from "lucide-react"
import { SummaryList, actionButtonClass } from "@/components/portal/appointments/shared"
import { EmptyState, ErrorState, LoadingCards, PageContainer, PageHeader, SectionHeading, StatusChip, type ChipTone } from "@/components/portal/ui"
import { useAppointment } from "@/hooks/useAppointments"
import { useVisits } from "@/hooks/useVisits"
import { STATUS_STYLES, canManage, formatFee, formatLongDate, formatTime, getLocationLabel, getReference } from "@/lib/appointments"
import { ROUTES } from "@/lib/constants"
import { getVisitTab, type VisitTab } from "@/lib/visits"
import { WELLBEING_MESSAGE_PATH, wellbeingSessionPath } from "@/lib/wellbeing"
import type { Appointment, AppointmentStatus, AppointmentType } from "@/types"
import { ServiceRow } from "../shared"
import { CARD_GRID } from "@/components/portal/styles"

const STATUS_TONES: Record<AppointmentStatus, ChipTone> = {
  confirmed: "green",
  rescheduled: "blue",
  slot_held: "amber",
  doctor_unavailable: "amber",
  cancelled: "grey",
  patient_no_show: "grey",
}

const FORMAT_LABELS: Record<AppointmentType, string> = {
  video: "Secure online session",
  audio: "Phone session",
  in_person: "In-person session",
}

const TAB_LABELS: Record<VisitTab, string> = { upcoming: "Upcoming", past: "Past", cancelled: "Cancelled" }

/** The next session, laid out as in the design */
function NextSession({ session }: { session: Appointment }) {
  const price = formatFee(session)
  const rows = [
    { label: "Session", value: session.serviceName || "Wellbeing session" },
    { label: "Practitioner", value: session.providerName || "To be confirmed" },
    { label: "Date", value: session.startsAt ? formatLongDate(session.startsAt) : "To be confirmed" },
    { label: "Time", value: session.startsAt ? `${formatTime(session.startsAt)} · UK time` : "To be confirmed" },
    { label: "Format", value: FORMAT_LABELS[session.consultationMode] },
    ...(session.consultationMode === "in_person" ? [{ label: "Location", value: getLocationLabel(session) }] : []),
    ...(price ? [{ label: "Price", value: price }] : []),
  ]

  return (
    <>
      <PageHeader title="Your wellbeing session" description={`Reference ${getReference(session)}`} />

      <div>
        <StatusChip tone={STATUS_TONES[session.status]}>{STATUS_STYLES[session.status].label}</StatusChip>
        <div className="mt-1">
          <SummaryList rows={rows} />
        </div>
      </div>

      {canManage(session) && (
        <div className="space-y-3">
          {session.consultationMode === "video" && (
            <Link href={wellbeingSessionPath(session.id, "join")} className={actionButtonClass("primary", "justify-center")}>
              Join session
            </Link>
          )}
          <Link href={wellbeingSessionPath(session.id, "reschedule")} className={actionButtonClass("outline", "justify-center border-blue-200 text-[#0062F5]")}>
            Reschedule session
          </Link>
          <Link
            href={wellbeingSessionPath(session.id, "cancel")}
            className="block w-full rounded-xl py-3 text-center text-base sm:text-[17px] font-semibold text-[#0062F5] hover:underline underline-offset-4"
          >
            Cancel session
          </Link>
        </div>
      )}

      <ServiceRow
        size="lg"
        item={{
          title: "Message your practitioner",
          description: "Send a message about this session.",
          href: WELLBEING_MESSAGE_PATH,
          icon: MessageSquareText,
          tone: "blue",
        }}
      />
    </>
  )
}

export function MySessions() {
  const visits = useVisits()
  const [now] = useState(() => Date.now())

  const sessions = useMemo(
    () =>
      (visits.data ?? [])
        .filter((visit) => visit.service === "wellbeing")
        .sort((a, b) => new Date(a.scheduledStartsAt).getTime() - new Date(b.scheduledStartsAt).getTime()),
    [visits.data]
  )

  const next = sessions.find((visit) => getVisitTab(visit, now) === "upcoming") ?? null
  const nextAppointment = useAppointment(next ? next.id : null)
  const nextSession = nextAppointment.data
  const others = sessions.filter((visit) => visit !== next)

  const isLoading = (visits.isLoading && !visits.data) || (next && nextAppointment.isLoading)

  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      {nextSession ? (
        <NextSession session={nextSession} />
      ) : (
        <PageHeader title="My sessions" description="Every session you book in Wellbeing is kept here." />
      )}

      {isLoading && <LoadingCards count={2} label="Loading your sessions" />}
      {nextAppointment.error && <ErrorState message={nextAppointment.error} onRetry={nextAppointment.reload} />}
      {visits.error && <ErrorState message={visits.error} onRetry={visits.reload} />}

      {!isLoading && !visits.error && sessions.length === 0 && (
        <EmptyState icon={CalendarDays} title="No wellbeing sessions yet" description="Sessions you book in Wellbeing will appear here." />
      )}

      {others.length > 0 && (
        <section aria-labelledby="other-sessions" className="space-y-3">
          <SectionHeading id="other-sessions" title={next ? "Your other sessions" : "Your sessions"} />
          <ul className={CARD_GRID}>
            {others.map((visit) => (
              <li key={visit.id}>
                <ServiceRow
                  item={{
                    title: visit.title,
                    description: [
                      visit.scheduledStartsAt && formatLongDate(visit.scheduledStartsAt),
                      visit.scheduledStartsAt && formatTime(visit.scheduledStartsAt),
                      visit.providerOrWorkerName,
                      TAB_LABELS[getVisitTab(visit, now)],
                    ]
                      .filter(Boolean)
                      .join(" · "),
                    href: wellbeingSessionPath(visit.id),
                    icon: Sprout,
                    tone: "green",
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {!next && !isLoading && (
        <Link href={ROUTES.PORTAL.WELLBEING} className={actionButtonClass("primary", "justify-center")}>
          Book a session
        </Link>
      )}
    </PageContainer>
  )
}
