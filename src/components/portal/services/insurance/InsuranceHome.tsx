"use client"

import React from "react"
import Link from "next/link"
import { Check, Clock, FileText, HeartPulse, Info, Plus, ShieldCheck, Users, type LucideIcon } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { PageContainer, PageHeader, SectionHeading, type ActionItem } from "@/components/portal/ui"
import { COVER_CATEGORIES, type CoverCategory } from "@/lib/insurance"
import { ROUTES } from "@/lib/constants"
import { ServiceRow } from "../shared"
import { CARD_GRID } from "@/components/portal/styles"

/** Starts a message to the insurance support team */
export const INSURANCE_SUPPORT_HREF = `${ROUTES.PORTAL.NEW_MESSAGE}?team=insurance&topic=insurance_query`

const START: ActionItem[] = [
  { title: "Explore insurance", description: "See the types of cover available", href: ROUTES.PORTAL.INSURANCE_EXPLORE, icon: ShieldCheck, tone: "blue" },
  { title: "Link an existing policy", description: "Connect your policy to your account", href: ROUTES.PORTAL.INSURANCE_LINK, icon: Plus, tone: "blue" },
]

const YOUR_INSURANCE: ActionItem[] = [
  { title: "My policies", description: "Policy details and documents", href: ROUTES.PORTAL.INSURANCE_POLICIES, icon: FileText, tone: "blue" },
  { title: "Check service cover", description: "Check a specific service before booking", href: ROUTES.PORTAL.INSURANCE_CHECK_COVER, icon: Check, tone: "blue" },
  { title: "Claims & support", description: "Follow a claim or contact your provider", href: ROUTES.PORTAL.INSURANCE_SUPPORT, icon: Clock, tone: "blue" },
]

export function InsuranceHome() {
  return (
    <PageContainer className="space-y-5">
      <PageHeader
        eyebrow={<span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-emerald-700">Insurance</span>}
        title="Cover with clarity"
        description="Understand your options and manage your policies."
      />

      <ul className={CARD_GRID}>
        {START.map((item) => (
          <li key={item.title}>
            <ServiceRow item={item} size="lg" />
          </li>
        ))}
      </ul>

      <section aria-labelledby="your-insurance" className="space-y-3 pt-2">
        <SectionHeading id="your-insurance" title="Your insurance" />
        <ul className={CARD_GRID}>
          {YOUR_INSURANCE.map((item) => (
            <li key={item.title}>
              <ServiceRow item={item} size="lg" />
            </li>
          ))}
        </ul>
      </section>

      <Notice icon={Info}>
        Cover and claims depend on the policy terms and provider confirmation. Linking a policy does not guarantee cover.
      </Notice>
    </PageContainer>
  )
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "health-insurance": ShieldCheck,
  "care-related-cover": HeartPulse,
  "personal-protection": Users,
}

export function InsuranceExplore() {
  return (
    <PageContainer className="space-y-5">
      <PageHeader title="Explore your cover options" description="The types of cover our insurance team can help you with." />

      <ul className={CARD_GRID}>
        {COVER_CATEGORIES.map((category) => (
          <li key={category.slug}>
            <ServiceRow
              size="lg"
              item={{
                title: category.title,
                description: category.summary,
                href: `${ROUTES.PORTAL.INSURANCE_EXPLORE}/${category.slug}`,
                icon: CATEGORY_ICONS[category.slug],
                tone: "blue",
              }}
            />
          </li>
        ))}
      </ul>

      <Notice icon={Info}>
        Products, prices and eligibility come from the insurance provider. LifeCome Health does not give insurance advice.
      </Notice>
    </PageContainer>
  )
}

export function CoverCategoryDetail({ category }: { category: CoverCategory }) {
  return (
    <PageContainer className="space-y-5">
      <PageHeader title={category.title} description={category.description} />

      <section aria-labelledby="cover-review" className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 sm:p-5">
        <h2 id="cover-review" className="text-lg font-bold text-slate-900">
          What to review
        </h2>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Your provider must give you the product information before you make a decision.
        </p>
      </section>

      <ul className="space-y-2.5" aria-label="Things to check">
        {category.review.map((item) => (
          <li key={item} className="flex items-center gap-2.5 text-sm sm:text-[15px] text-slate-600">
            <Check className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden />
            {item}
          </li>
        ))}
      </ul>

      <Notice icon={Info}>An enquiry is not a quotation, insurance advice or cover.</Notice>

      <div className="space-y-3">
        <Link href={`${ROUTES.PORTAL.INSURANCE_ENQUIRY}?interest=${category.interest}`} className={actionButtonClass("primary", "justify-center")}>
          Make an enquiry
        </Link>
        <Link href={INSURANCE_SUPPORT_HREF} className={actionButtonClass("outline", "justify-center border-blue-200")}>
          Ask insurance support
        </Link>
      </div>
    </PageContainer>
  )
}
