"use client"

import React from "react"
import { ChevronDown, CircleAlert, Hospital, Mail, MessageSquareText /* , ShieldCheck */ } from "lucide-react" // INSURANCE PAUSED: ShieldCheck is only used by Insurance support
import { ActionRow, PageContainer, PageHeader, type ActionItem } from "@/components/portal/ui"
import { ROUTES, SUPPORT_EMAIL } from "@/lib/constants"

const EMAIL_SUPPORT: ActionItem = {
  title: "Email support",
  description: SUPPORT_EMAIL,
  href: `mailto:${SUPPORT_EMAIL}`,
  icon: Mail,
  tone: "blue",
}

const FAQS: { question: string; answer: string }[] = [
  {
    question: "How do I change or cancel an appointment?",
    answer:
      "Open Visits, choose the appointment and select Reschedule or Cancel. Any cancellation terms for that appointment are shown before you confirm.",
  },
  {
    question: "Where can I find my care plan?",
    answer: "Open Health records from Home. Your records, care plans and documents shared by your care team are kept there.",
  },
  {
    question: "Where can I see my tests and results?",
    answer: "Open Tests & Health Checks from Home, then My tests & results to track your samples and see your next steps.",
  },
  // INSURANCE PAUSED: the tests question has taken its place. Uncomment to bring it back
  // {
  //   question: "Can I use insurance for every service?",
  //   answer:
  //     "Cover depends on your policy and the service you choose. Check Membership & benefits in your profile, or contact Insurance support before you book.",
  // },
  {
    question: "Where are my shop orders?",
    answer: "Open Wellbeing, then Wellbeing Shop and My orders to see your orders and their delivery status.",
  },
  {
    question: "How do I update my personal details?",
    answer: "Go to Profile, then Personal details. Keep your phone number and address up to date so your care team can reach you.",
  },
]

const SUPPORT_OPTIONS: ActionItem[] = [
  { title: "Contact support", description: "Send a service or account enquiry", href: ROUTES.PORTAL.CONTACT_SUPPORT, icon: MessageSquareText, tone: "blue" },
  { title: "Tests & results support", description: "Questions about a check, a sample or your results", href: `${ROUTES.PORTAL.NEW_MESSAGE}?team=gp&topic=clinical_query`, icon: Hospital, tone: "blue" },
  // INSURANCE PAUSED: Tests & results support has taken its place. Uncomment to bring it back
  // { title: "Insurance support", description: "Policy, cover and claims questions", href: ROUTES.PORTAL.INSURANCE_SUPPORT, icon: ShieldCheck, tone: "blue" },
  EMAIL_SUPPORT,
  { title: "Urgent help", description: "What to do when you need urgent assistance", href: ROUTES.PORTAL.URGENT_HELP, icon: CircleAlert, tone: "blue" },
]

// Support requests go to the care team's messages, so they need an account. A signed-out
// visitor is asked to sign in first and lands on the form afterwards.
const SIGNED_OUT_OPTIONS: ActionItem[] = [
  {
    title: "Contact support",
    description: "Sign in to send a service or account enquiry",
    href: `${ROUTES.AUTH.LOGIN}?from=${encodeURIComponent(ROUTES.PORTAL.CONTACT_SUPPORT)}`,
    icon: MessageSquareText,
    tone: "blue",
  },
  { ...EMAIL_SUPPORT, description: `Can't sign in? Email ${SUPPORT_EMAIL}` },
  { title: "Urgent help", description: "What to do when you need urgent assistance", href: ROUTES.URGENT_HELP, icon: CircleAlert, tone: "blue" },
]

export function HelpAndSupport({ signedIn = true }: { signedIn?: boolean }) {
  const options = signedIn ? SUPPORT_OPTIONS : SIGNED_OUT_OPTIONS
  return (
    <PageContainer className="space-y-6">
      <PageHeader title="How can we help?" description="Find answers or contact the right team." />

      <section aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="sr-only">
          Common questions
        </h2>
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
          {FAQS.map(({ question, answer }) => (
            <details key={question} className="group">
              <summary className="flex items-center justify-between gap-4 px-4 sm:px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[15px] font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0062F5]">
                {question}
                <ChevronDown className="w-5 h-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
              </summary>
              <p className="px-4 sm:px-5 pb-4 -mt-1 text-sm sm:text-[15px] text-slate-600 leading-relaxed">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <nav aria-label="Support options">
        <ul className="space-y-3">
          {options.map((item) => (
            <li key={item.title}>
              <ActionRow item={item} />
            </li>
          ))}
        </ul>
      </nav>
    </PageContainer>
  )
}
