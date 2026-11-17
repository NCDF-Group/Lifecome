import React from "react"
import Link from "next/link"
import type { LucideIcon } from "lucide-react"

const PRIMARY =
  "inline-flex items-center justify-center gap-1.5 bg-[#0062F5] hover:bg-[#0052cc] text-white text-sm font-medium px-6 py-3 rounded-[4px] transition-colors cursor-pointer"
const SECONDARY =
  "inline-flex items-center justify-center gap-1.5 border border-slate-200 bg-white hover:border-slate-300 text-slate-800 text-sm font-medium px-6 py-3 rounded-[4px] transition-colors cursor-pointer"

/** The card shown for "page not found" and "something went wrong", in the portal and on the public site */
export function StatusPage({
  icon: Icon,
  eyebrow,
  title,
  description,
  primary,
  secondary,
}: {
  icon: LucideIcon
  eyebrow: string
  title: string
  description: string
  primary: { label: string; href?: string; onClick?: () => void }
  secondary?: { label: string; href: string }
}) {
  return (
    <div className="w-full max-w-xl mx-auto mt-10 bg-white border border-slate-100 rounded-3xl p-8 sm:p-10 text-center shadow-xs">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-[#0062F5] flex items-center justify-center">
        <Icon className="w-7 h-7" aria-hidden />
      </div>
      <p className="mt-6 text-[11px] font-bold uppercase tracking-wider text-slate-500">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight">{title}</h1>
      <p className="mt-3 text-sm text-slate-500 leading-relaxed">{description}</p>
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
        {primary.href ? (
          <Link href={primary.href} className={PRIMARY}>
            {primary.label}
          </Link>
        ) : (
          <button type="button" onClick={primary.onClick} className={PRIMARY}>
            {primary.label}
          </button>
        )}
        {secondary && (
          <Link href={secondary.href} className={SECONDARY}>
            {secondary.label}
          </Link>
        )}
      </div>
    </div>
  )
}
