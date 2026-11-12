"use client"

import React from "react"
import { Clock, FileText, Heart, Hospital, Info, Lock, Stethoscope } from "lucide-react"
import { Notice } from "@/components/portal/messages/shared"
import { PageContainer, PageHeader, type ActionItem } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { ServiceRow } from "../shared"

const TESTS = ROUTES.PORTAL.TESTS

// Each check opens its own page; until those screens are built they show "Coming soon"
const CHECKS: ActionItem[] = [
  { title: "General Health Checks", description: "A focused review of your health and risk factors", href: ROUTES.PORTAL.GENERAL_HEALTH_CHECK, icon: Heart, tone: "blue" },
  { title: "Diabetes & Cholesterol", description: "Clinician-selected metabolic checks", href: `${TESTS}/diabetes-cholesterol`, icon: Hospital, tone: "blue" },
  { title: "Sexual Health Check", description: "Private, paid testing for adults 18+", href: `${TESTS}/sexual-health`, icon: Lock, tone: "green" },
  { title: "Blood & Urine Tests", description: "Tests matched to your clinical needs", href: `${TESTS}/blood-urine`, icon: FileText, tone: "blue" },
  { title: "Heart & Breathing", description: "Assessment-led heart and breathing checks", href: `${TESTS}/heart-breathing`, icon: Stethoscope, tone: "blue" },
  { title: "My tests & results", description: "Track samples and review your next steps", href: ROUTES.PORTAL.MY_TESTS, icon: Clock, tone: "blue" },
]

export function TestsHome() {
  return (
    <PageContainer className="space-y-5">
      <PageHeader
        eyebrow={<span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-emerald-700">Tests and health checks</span>}
        title="Know more about your health."
        description="Choose a check, understand the process and get support with your results."
      />

      <section aria-labelledby="tests-intro" className="rounded-3xl border border-[#DCE8FB] bg-gradient-to-br from-[#EAF2FE] to-[#E8F7EE] p-6 sm:p-7">
        <Hospital className="w-9 h-9 text-[#0062F5]" aria-hidden />
        <h2 id="tests-intro" className="mt-5 text-xl sm:text-2xl font-bold text-slate-900">
          Checks with a clear next step
        </h2>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Clinician-led assessment, appropriate tests and guidance after your results.
        </p>
      </section>

      <ul className="space-y-2.5">
        {CHECKS.map((item) => (
          <li key={item.title}>
            <ServiceRow item={item} size="lg" />
          </li>
        ))}
      </ul>

      <Notice icon={Info}>Services, clinic availability and prices are confirmed before you book.</Notice>
    </PageContainer>
  )
}
