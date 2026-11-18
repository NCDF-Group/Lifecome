"use client"

import Link from "next/link"
import { Database, Flower2, Hospital, Info, LifeBuoy, Monitor, Users } from "lucide-react"
import { ActionButtonContent, actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { ServiceChecklist, ServiceInfo } from "@/components/portal/services/shared"
import { PageColumns, PageContainer, PageHeader, SidePanel } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { feeLabel, useWellbeingService } from "@/hooks/useWellbeingSession"
import { WELLBEING_SERVICES, wellbeingPath } from "@/lib/wellbeing"

const SERVICE = WELLBEING_SERVICES["stress-relaxation"]

const STEPS = ["Reflect on your routines", "Explore general relaxation approaches", "Plan time to recharge"]

export default function StressRelaxationPage() {
  const pricing = useWellbeingService("stress-relaxation")

  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      <div className="flex items-center gap-3 sm:gap-5">
        <span aria-hidden className="w-16 h-16 sm:w-[92px] sm:h-[92px] rounded-2xl bg-[#F1F9F4] flex items-center justify-center shrink-0">
          <span className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-emerald-100/70 text-emerald-600 flex items-center justify-center">
            <Flower2 className="w-6 h-6 sm:w-7 sm:h-7" />
          </span>
        </span>
        <PageHeader title="Stress & relaxation" description="A supportive space for everyday pressures." />
      </div>

      <PageColumns
        aside={
          <SidePanel>
            <div className="space-y-2.5">
              <Link href={wellbeingPath("stress-relaxation", "practitioner")} className={actionButtonClass("primary")}>
                <ActionButtonContent icon={Users} align="start">
                  Book online
                </ActionButtonContent>
              </Link>
              <Link href={wellbeingPath("stress-relaxation", "branch")} className={actionButtonClass("outline")}>
                <ActionButtonContent icon={Hospital} align="start">
                  Book in person
                </ActionButtonContent>
              </Link>
              <Link href={ROUTES.PORTAL.URGENT_HELP} className={actionButtonClass("soft", "text-[#0062F5]")}>
                <ActionButtonContent icon={LifeBuoy} align="start">
                  Need urgent help?
                </ActionButtonContent>
              </Link>
            </div>
          </SidePanel>
        }
      >
        <ServiceChecklist items={STEPS} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
          <ServiceInfo icon={Monitor} tone="blue" label={SERVICE.format}>
            {SERVICE.length}
          </ServiceInfo>
          <ServiceInfo icon={Database} tone="green" label="Fee">
            {feeLabel(pricing)}
          </ServiceInfo>
        </div>

        <Notice icon={Info}>This is wellbeing support.</Notice>
      </PageColumns>
    </PageContainer>
  )
}
