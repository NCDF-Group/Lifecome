import type { Metadata } from "next"
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage"
import { SUPPORT_EMAIL } from "@/lib/constants"

export const metadata: Metadata = { title: "Terms of use | LifeCome Health" }

const SECTIONS: LegalSection[] = [
  {
    heading: "About these terms",
    body: [
      "These terms apply whenever you use the LifeCome Health website or app. By creating an account or booking a service, you agree to them. Please read them alongside our privacy notice.",
    ],
  },
  {
    heading: "Our services",
    body: [
      "LifeCome Health brings together GP appointments, professional care, wellbeing support, a wellbeing shop and insurance guidance in one account. Each service is delivered by a qualified provider. Before you commit, we show you who will provide the service, what it costs, and its cancellation and service terms.",
    ],
  },
  {
    heading: "Not for emergencies",
    body: [
      "Appointments and messages are not an emergency service. If someone is seriously ill or injured and their life is at risk, call 999. For urgent help that is not an emergency, use NHS 111.",
    ],
  },
  {
    heading: "Your account",
    body: [
      [
        "Give accurate details and keep them up to date, so your care team can provide safe care.",
        "Keep your sign-in details private. Tell us straight away if you think someone else has used your account.",
        "Only book services for yourself, or for someone you're allowed to act for.",
      ],
    ],
  },
  {
    heading: "Bookings, payments and cancellations",
    body: [
      "The price and any cancellation terms are shown before you confirm a booking or order. If you cancel, the terms shown when you booked apply. Where your employer or insurer pays for a service, your eligibility is confirmed by them, and some services may not be covered.",
    ],
  },
  {
    heading: "Using LifeCome Health fairly",
    body: [
      "Please don't misuse the service, try to access other people's information, or interfere with how it works. We expect everyone to treat our clinicians and staff with respect. We may suspend or close an account that is used unlawfully or abusively.",
    ],
  },
  {
    heading: "Changes to these terms",
    body: [
      "We may update these terms as our services change. If we make an important change, we'll tell you before it takes effect.",
    ],
  },
  {
    heading: "Questions or complaints",
    body: [
      `If you have a question about these terms or want to raise a complaint, go to Help & support in your account and choose Contact support, or email ${SUPPORT_EMAIL}. We'll look into it and reply to you.`,
    ],
  },
]

export default function TermsPage() {
  return <LegalPage title="Terms of use" summary="The terms for using LifeCome Health." updated="November 2026" sections={SECTIONS} />
}
