"use client"

import React from "react"
import { PublicShell } from "@/components/layout/PublicShell"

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
  return (
    <PublicShell>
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
    </PublicShell>
  )
}
