"use client"

import Link from "next/link"
import { BellOff, FileText, FlaskConical, Lock, PhoneCall, UserCheck, type LucideIcon } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { ActionRow, IconBadge, PageContainer, PageHeader } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"

/** The booking steps (TestBooking) */
const BOOKING = `${ROUTES.PORTAL.SEXUAL_HEALTH_CHECK}/book`

const PRIVACY_POINTS: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: PhoneCall,
    title: "You choose how we contact you",
    description: "When you book, pick your preferred notification and tell us whether a telephone callback is safe.",
  },
  {
    icon: BellOff,
    title: "Discreet notifications",
    description: "Notifications only ever say that an update is ready. Clinical details never appear in a notification or on your lock screen.",
  },
  {
    icon: FlaskConical,
    title: "Results stay in your account",
    description: "Clinician-reviewed results are shown in My tests, behind your secure sign-in.",
  },
  {
    icon: UserCheck,
    title: "Seen by the clinicians caring for you",
    description: "Your answers and results are used by the clinicians involved in your check. Wider sharing with your care team follows your privacy choices.",
  },
]

export function SexualHealthPrivacy() {
  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader title="How privacy works" description="Your Sexual Health Check is private and handled with discretion." />

      <ul className="space-y-3" aria-label="How your privacy is protected">
        {PRIVACY_POINTS.map(({ icon, title, description }) => (
          <li key={title} className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
            <IconBadge icon={icon} tone="blue" variant="tinted" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">{title}</h2>
              <p className="mt-1 text-sm sm:text-[15px] text-slate-500 leading-relaxed">{description}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-3">
        <ActionRow
          iconVariant="circle"
          item={{
            title: "Privacy & permissions",
            description: "Choose how your information is shared",
            href: ROUTES.PORTAL.PRIVACY_SETTINGS,
            icon: Lock,
            tone: "blue",
          }}
        />
        <ActionRow
          iconVariant="circle"
          item={{
            title: "Read the privacy notice",
            description: "How we collect, use and protect your information",
            href: ROUTES.PRIVACY,
            icon: FileText,
            tone: "blue",
          }}
        />
      </div>

      <Link href={BOOKING} className={actionButtonClass("primary", "justify-center")}>
        Continue with this check
      </Link>
    </PageContainer>
  )
}
