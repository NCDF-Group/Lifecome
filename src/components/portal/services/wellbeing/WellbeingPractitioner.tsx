"use client"

import Link from "next/link"
import { Calendar, ChevronLeft, Clock, Database, MessageCircleMore, Monitor, UserX } from "lucide-react"
import { ActionButtonContent, actionButtonClass } from "@/components/portal/appointments/shared"
import { Avatar, CARD_GRID, EmptyState, ErrorState, IconBadge, LoadingCards, PageContainer, PageHeader, TONES, type Tone } from "@/components/portal/ui"
import { feeLabel, useWellbeingPractitioners, useWellbeingService } from "@/hooks/useWellbeingSession"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { WELLBEING_SERVICES, wellbeingPath, type WellbeingServiceId } from "@/lib/wellbeing"
import type { Doctor } from "@/types"
import { EYEBROW, ServiceRow } from "../shared"

function PractitionerCard({ serviceId, practitioner, fee }: { serviceId: WellbeingServiceId; practitioner: Doctor; fee: string }) {
  const service = WELLBEING_SERVICES[serviceId]
  const details: { icon: typeof Monitor; tone: Tone; label: string }[] = [
    { icon: Monitor, tone: "green", label: service.format },
    { icon: Clock, tone: "blue", label: service.length },
    ...(practitioner.languages.length > 0 ? [{ icon: MessageCircleMore, tone: "green" as Tone, label: practitioner.languages.join(", ") }] : []),
    { icon: Database, tone: "blue", label: `Fee ${fee}` },
  ]
  const headingId = `practitioner-${practitioner.id}`

  return (
    <section aria-labelledby={headingId} className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 space-y-3">
      <div className={cn("border rounded-2xl p-4 flex items-center gap-3 sm:gap-3.5", TONES.blue.card)}>
        <Avatar name={practitioner.displayName} tone="blue" className="w-14 h-14 text-lg" />
        <div className="min-w-0">
          <h2 id={headingId} className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
            {practitioner.displayName}
          </h2>
          <p className="text-[15px] text-slate-600 leading-snug">Wellbeing practitioner</p>
        </div>
      </div>

      <div>
        <p className={cn(EYEBROW, "px-1")}>Details</p>
        <ul className="mt-1 divide-y divide-slate-100">
          {details.map(({ icon, tone, label }) => (
            <li key={label} className="flex items-center gap-3 px-1 py-2.5">
              <IconBadge icon={icon} tone={tone} variant="tinted" size="sm" />
              <span className="text-[15px] sm:text-base font-semibold text-slate-900">{label}</span>
            </li>
          ))}
        </ul>
      </div>

      <Link
        href={wellbeingPath(serviceId, "session", { practitioner: practitioner.id })}
        aria-label={`Choose a session with ${practitioner.displayName}`}
        className={actionButtonClass("primary", "sm:w-full")}
      >
        <ActionButtonContent icon={Calendar} align="start">
          Choose a session
        </ActionButtonContent>
      </Link>
    </section>
  )
}

export function WellbeingPractitioner({ serviceId }: { serviceId: WellbeingServiceId }) {
  const service = WELLBEING_SERVICES[serviceId]
  const practitioners = useWellbeingPractitioners()
  const pricing = useWellbeingService(serviceId)
  const list = practitioners.data?.filter((practitioner) => practitioner.networkStatus === "active") ?? []

  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      <PageHeader title="Wellbeing practitioner" description="Choose who you would like your session with." />

      <ServiceRow item={{ eyebrow: "Focus", title: service.title, href: wellbeingPath(serviceId), icon: service.icon, tone: "green" }} />

      {practitioners.isLoading && <LoadingCards count={2} label="Loading practitioners" />}
      {practitioners.error && <ErrorState message={practitioners.error} onRetry={practitioners.reload} />}
      {pricing.error && <ErrorState message={pricing.error} onRetry={pricing.reload} />}

      {practitioners.data && list.length === 0 && (
        <EmptyState
          icon={UserX}
          title="No practitioners available right now"
          description="Please check again soon, or message the wellbeing team and they will help you book."
        />
      )}

      {pricing.isUnavailable && list.length > 0 && (
        <ErrorState message="This session type can't be booked online at the moment. Please message the wellbeing team." />
      )}

      {list.length > 0 && !pricing.isUnavailable && (
        <div className={CARD_GRID}>
          {list.map((practitioner) => (
            <PractitionerCard key={practitioner.id} serviceId={serviceId} practitioner={practitioner} fee={feeLabel(pricing)} />
          ))}
        </div>
      )}

      <div className="pt-3 sm:pt-5">
        <Link href={ROUTES.PORTAL.WELLBEING} className={actionButtonClass("soft", "justify-center gap-1.5 text-[#0062F5]")}>
          <ChevronLeft className="w-5 h-5 shrink-0" aria-hidden />
          Back to wellbeing
        </Link>
      </div>
    </PageContainer>
  )
}
