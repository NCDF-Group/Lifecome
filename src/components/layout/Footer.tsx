import React from "react"
import Link from "next/link"
import { BrandLogo } from "@/components/common/BrandLogo"
import { SUPPORT_EMAIL } from "@/lib/constants"

export function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 text-sm text-slate-600">
          {/* Logo matching Figma */}
          <BrandLogo variant="health" href="/" size="sm" />

          {/* Links matching Figma */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-600">
            <Link href="/gp-care" className="hover:text-[#0062F5] transition-colors">
              GP services
            </Link>
            <Link href="/wellbeing" className="hover:text-[#0062F5] transition-colors">
              Wellbeing
            </Link>
            <Link href="/professional-care" className="hover:text-[#0062F5] transition-colors">
              Professional Care
            </Link>
            <Link href="/tests-health-checks" className="hover:text-[#0062F5] transition-colors">
              Tests & Health Checks
            </Link>
            {/* INSURANCE PAUSED: Tests & Health Checks has taken its place. Uncomment to bring it back
            <Link href="/insurance" className="hover:text-[#0062F5] transition-colors">
              Insurance
            </Link>
            */}
            <span className="text-slate-300 hidden sm:inline">|</span>
            <Link href="/help" className="hover:text-[#0062F5] transition-colors">
              Contact
            </Link>
            <Link href="/privacy" className="hover:text-[#0062F5] transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#0062F5] transition-colors">
              Terms
            </Link>
            <Link href="/accessibility" className="hover:text-[#0062F5] transition-colors">
              Accessibility
            </Link>
          </div>

          <div className="flex flex-col items-center lg:items-end gap-1 text-xs text-slate-400">
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-slate-600 hover:text-[#0062F5] transition-colors">
              {SUPPORT_EMAIL}
            </a>
            <span>&copy; {new Date().getFullYear()} LifeCome Health</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
