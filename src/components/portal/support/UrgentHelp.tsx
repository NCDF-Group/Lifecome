"use client"

import React from "react"
import Link from "next/link"
import { Info } from "lucide-react"
import { Notice } from "@/components/portal/messages/shared"
import { FOCUS_RING, PageContainer, PageHeader } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"

const NHS_111_ONLINE = "https://111.nhs.uk/"
const NHS_EMERGENCY_GUIDANCE = "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/"

const BUTTON = cn(
  "w-full min-h-[52px] rounded-xl border px-4 py-3 flex items-center justify-center text-base sm:text-[17px] font-semibold transition-colors",
  FOCUS_RING
)

function GuidanceCard({ title, children, tone }: { title: string; children: React.ReactNode; tone: "blue" | "grey" }) {
  return (
    <section className={cn("rounded-2xl border p-4 sm:p-5", tone === "blue" ? "border-[#DCE8FB] bg-[#F0F6FF]" : "border-slate-200 bg-slate-50")}>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">{children}</p>
    </section>
  )
}

/** `homeHref` is the dashboard inside the portal, and the public home page for signed-out visitors. */
export function UrgentHelp({ homeHref = ROUTES.PORTAL.DASHBOARD }: { homeHref?: string }) {
  return (
    <PageContainer narrow className="space-y-4">
      <PageHeader title="Need urgent help?" description="LifeCome Health appointments and messages are not an emergency service." />

      <div className="space-y-4 pt-2">
        <GuidanceCard title="Emergency in the UK" tone="blue">
          If there is an immediate threat to life, call 999.
        </GuidanceCard>
        <a href="tel:999" className={cn(BUTTON, "bg-[#0062F5] hover:bg-[#0052cc] text-white border-transparent shadow-sm shadow-blue-600/20")}>
          Call 999
        </a>

        <GuidanceCard title="Urgent medical help in England" tone="grey">
          For urgent medical help when it is not an emergency, use NHS 111.
        </GuidanceCard>
        <a
          href={NHS_111_ONLINE}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(BUTTON, "bg-white hover:bg-blue-50/60 text-[#0062F5] border-slate-300")}
        >
          Open NHS 111 online · England
          <span className="sr-only">(opens in a new tab)</span>
        </a>

        <a
          href={NHS_EMERGENCY_GUIDANCE}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded text-xs sm:text-sm font-medium text-[#0062F5] underline underline-offset-2 hover:text-[#0050C7]"
        >
          Read NHS emergency guidance
          <span className="sr-only">(opens in a new tab)</span>
        </a>

        <Notice icon={Info}>
          Outside England, use the appropriate urgent health service for your location. Outside the UK, use the local
          emergency number.
        </Notice>
      </div>

      <div className="text-center pt-3">
        <Link
          href={homeHref}
          className={cn("inline-block rounded-lg px-4 py-2 text-base font-semibold text-[#0062F5] hover:underline", FOCUS_RING)}
        >
          Return home
        </Link>
      </div>
    </PageContainer>
  )
}
