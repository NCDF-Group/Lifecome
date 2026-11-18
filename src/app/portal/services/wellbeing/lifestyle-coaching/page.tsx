"use client"

import Link from "next/link"
import { Clock, FileText, Hospital, Leaf, Monitor, Tag, Users } from "lucide-react"
import { ActionButtonContent, actionButtonClass } from "@/components/portal/appointments/shared"
import { ServiceChecklist } from "@/components/portal/services/shared"
import { IconBadge, PageColumns, PageContainer, PageHeader, SectionHeading, SidePanel, TONES } from "@/components/portal/ui"
import { feeLabel, useWellbeingService } from "@/hooks/useWellbeingSession"
import { cn } from "@/lib/utils"
import { WELLBEING_PLAN_PATH, WELLBEING_SERVICES, wellbeingPath } from "@/lib/wellbeing"

const SERVICE = WELLBEING_SERVICES["lifestyle-coaching"]

const STEPS = ["Explore the habits that matter to you", "Set a manageable personal goal", "Review your progress with a practitioner"]

// Only the fee shows its label; the format and length read fine on their own
const sessionDetails = (fee: string) => [
  { icon: Monitor, label: "Format", value: SERVICE.format, showLabel: false },
  { icon: Clock, label: "Length", value: SERVICE.length, showLabel: false },
  { icon: Tag, label: "Fee", value: fee, showLabel: true },
]

export default function LifestyleCoachingPage() {
  const pricing = useWellbeingService("lifestyle-coaching")

  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      <div className={cn("border rounded-2xl p-4 flex items-center justify-between gap-4", TONES.green.card)}>
        <PageHeader title="Lifestyle coaching" description="Create realistic routines that fit your life." />
        <span
          aria-hidden
          className="w-16 h-16 sm:w-24 sm:h-24 rounded-full border-2 border-white/80 bg-[#F1F9F4] text-emerald-700 flex items-center justify-center shrink-0 shadow-[0_0_28px_6px_rgba(16,185,129,0.16)]"
        >
          <Leaf className="w-8 h-8 sm:w-12 sm:h-12" />
        </span>
      </div>

      <PageColumns
        aside={
          <SidePanel>
            <div className="space-y-2.5">
              <Link href={wellbeingPath("lifestyle-coaching", "practitioner")} className={actionButtonClass("primary")}>
                <ActionButtonContent icon={Users} align="start">
                  Book online
                </ActionButtonContent>
              </Link>
              <Link href={wellbeingPath("lifestyle-coaching", "branch")} className={actionButtonClass("outline")}>
                <ActionButtonContent icon={Hospital} align="start">
                  Book in person
                </ActionButtonContent>
              </Link>
              <Link
                href={WELLBEING_PLAN_PATH}
                className={actionButtonClass("soft", "[&>svg:first-child]:text-[#0062F5] [&>svg:last-child]:text-[#0062F5]")}
              >
                <ActionButtonContent icon={FileText} align="start">
                  View my wellbeing plan
                </ActionButtonContent>
              </Link>
            </div>
          </SidePanel>
        }
      >
        <ServiceChecklist items={STEPS} />

        <section aria-labelledby="session-details" className={cn("border rounded-2xl p-4", TONES.blue.card)}>
          <SectionHeading id="session-details" title="Session details" />
          <dl className="mt-3 grid grid-cols-3 divide-x divide-[#DCE8FB]">
            {sessionDetails(feeLabel(pricing)).map(({ icon, label, value, showLabel }) => (
              <div key={label} className="px-1 sm:px-3 flex flex-col items-center justify-center gap-1.5 text-center">
                <IconBadge icon={icon} tone="blue" variant="tinted" />
                <dt className={cn(showLabel ? "text-xs sm:text-[13px] text-slate-500 leading-tight" : "sr-only")}>{label}</dt>
                <dd className="text-sm sm:text-[15px] font-semibold text-slate-900 leading-tight">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </PageColumns>
    </PageContainer>
  )
}
