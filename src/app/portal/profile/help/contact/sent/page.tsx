import type { Metadata } from "next"
import Link from "next/link"
import { Check } from "lucide-react"
import { PRIMARY_BUTTON } from "@/components/portal/styles"
import { PageContainer } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Request received | LifeCome Health" }

export default async function SupportSentPage({ searchParams }: { searchParams: Promise<{ thread?: string }> }) {
  const { thread } = await searchParams
  // Straight to the new conversation when the API returned its id
  const messagesHref = thread ? `${ROUTES.PORTAL.MESSAGES}/${encodeURIComponent(thread)}` : ROUTES.PORTAL.MESSAGES

  return (
    <PageContainer narrow className="space-y-6 pt-4 sm:pt-6">
      <span aria-hidden className="mx-auto w-[88px] h-[88px] rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
        <Check className="w-10 h-10" strokeWidth={2.25} />
      </span>

      <div role="status">
        <h1 className="text-[28px] sm:text-[32px] font-bold text-slate-900 tracking-tight leading-tight">We&rsquo;ve received your request</h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Our support team will reply to you in Messages. You can add more details there at any time.
        </p>
      </div>

      <Link href={messagesHref} className={cn(PRIMARY_BUTTON, "flex items-center justify-center px-4")}>
        Go to messages
      </Link>
    </PageContainer>
  )
}
