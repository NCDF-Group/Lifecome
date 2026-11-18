"use client"

import Link from "next/link"
import { Apple, Hospital, Info, Monitor, Tag, Users } from "lucide-react"
import { ActionButtonContent, actionButtonClass } from "@/components/portal/appointments/shared"
import { ServiceChecklist, ServiceInfo } from "@/components/portal/services/shared"
import { PageColumns, PageContainer, PageHeader, SidePanel } from "@/components/portal/ui"
import { feeLabel, useWellbeingService } from "@/hooks/useWellbeingSession"
import { WELLBEING_SERVICES, wellbeingPath } from "@/lib/wellbeing"

const SERVICE = WELLBEING_SERVICES["healthy-eating"]

const HIGHLIGHTS = ["Explore food routines", "Learn general healthy-eating principles", "Choose a practical next step"]

export default function HealthyEatingPage() {
  const pricing = useWellbeingService("healthy-eating")

  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      <div className="flex items-center gap-3 sm:gap-5">
        <span aria-hidden className="w-16 h-16 sm:w-[92px] sm:h-[92px] rounded-2xl bg-blue-50 text-[#0062F5] flex items-center justify-center shrink-0">
          <Apple className="w-8 h-8 sm:w-12 sm:h-12" />
        </span>
        <PageHeader title="Healthy eating support" description="Practical education for everyday choices." />
      </div>

      <PageColumns
        aside={
          <SidePanel>
            <div className="space-y-2.5">
              <Link href={wellbeingPath("healthy-eating", "practitioner")} className={actionButtonClass("primary")}>
                <ActionButtonContent icon={Users} align="start">
                  Book online
                </ActionButtonContent>
              </Link>
              <Link href={wellbeingPath("healthy-eating", "branch")} className={actionButtonClass("outline")}>
                <ActionButtonContent icon={Hospital} align="start">
                  Book in person
                </ActionButtonContent>
              </Link>
            </div>
          </SidePanel>
        }
      >
        <ServiceChecklist items={HIGHLIGHTS} />

        <div className="space-y-2">
          <ServiceInfo icon={Monitor} tone="blue" label={SERVICE.format}>
            {SERVICE.length}
          </ServiceInfo>
          <ServiceInfo icon={Tag} tone="green" label="Fee">
            {feeLabel(pricing)}
          </ServiceInfo>
        </div>

        <ServiceInfo icon={Info} tone="blue">
          For clinical dietary needs, ask your GP about appropriate support.
        </ServiceInfo>
      </PageColumns>
    </PageContainer>
  )
}
