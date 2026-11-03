"use client"

import React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeft } from "lucide-react"
import { BrandLogo } from "@/components/common/BrandLogo"
import { Footer } from "@/components/layout/Footer"
import { RegionBadge } from "@/components/portal/HeaderControls"
import { FOCUS_RING } from "@/components/portal/ui"
import { cn } from "@/lib/utils"

export interface LegalSection {
  heading: string
  /** Each entry is a paragraph; an array becomes a bulleted list. */
  body: (string | string[])[]
}

/**
 * The public terms and privacy pages. They're opened from registration as well as from
 * inside the account, so Back returns to wherever the reader came from.
 */
export function LegalPage({
  title,
  summary,
  updated,
  sections,
  children,
}: {
  title: string
  summary: string
  updated: string
  sections: LegalSection[]
  children?: React.ReactNode
}) {
  const router = useRouter()

  return (
    <div className="themed min-h-screen flex flex-col bg-white">
      <header className="border-b border-slate-100">
        <div className="max-w-3xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
          <BrandLogo variant="health" href="/" size="sm" />
          <RegionBadge />
        </div>
      </header>

      <main id="main-content" className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-12 sm:pt-8">
        <Link
          href="/"
          onClick={(event) => {
            // A page opened in a new tab has nowhere to go back to, so it follows the link home
            if (window.history.length <= 1) return
            event.preventDefault()
            router.back()
          }}
          className={cn("inline-flex items-center gap-1 rounded-lg mb-4 -ml-1 text-[15px] font-medium text-[#0062F5] hover:text-[#0050C7]", FOCUS_RING)}
        >
          <ChevronLeft className="w-5 h-5" aria-hidden />
          Back
        </Link>

        <h1 className="text-[28px] sm:text-[32px] font-bold text-slate-900 tracking-tight leading-tight">{title}</h1>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500">{summary}</p>
        <p className="mt-1 text-xs text-slate-400">Last updated {updated}</p>

        <div className="mt-8 space-y-7">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">{section.heading}</h2>
              <div className="mt-2 space-y-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                {section.body.map((block, index) =>
                  Array.isArray(block) ? (
                    <ul key={index} className="list-disc pl-5 space-y-1.5 marker:text-slate-400">
                      {block.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p key={index}>{block}</p>
                  )
                )}
              </div>
            </section>
          ))}
        </div>

        {children}
      </main>

      <Footer />
    </div>
  )
}
