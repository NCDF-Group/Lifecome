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

/**
 * The frame for public information pages (terms, privacy, help, accessibility, urgent help).
 * They're opened from the sign-in pages and the public site, so they mustn't sit behind sign-in,
 * and Back returns to wherever the reader came from.
 */
export function PublicShell({ children }: { children: React.ReactNode }) {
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

        {children}
      </main>

      <Footer />
    </div>
  )
}
