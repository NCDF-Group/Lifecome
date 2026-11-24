import type { Metadata } from "next"
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage"
import { PRIVACY_NOTICE_VERSION, SUPPORT_EMAIL } from "@/lib/constants"

export const metadata: Metadata = { title: "Privacy notice | LifeCome Health" }

const SECTIONS: LegalSection[] = [
  {
    heading: "Who we are",
    body: [
      "LifeCome Health is responsible for the personal information you share with us through our website and app. This notice explains what we collect, why we use it, and the choices you have.",
    ],
  },
  {
    heading: "What we collect",
    body: [
      [
        "Your contact and account details, such as your name, date of birth, email, phone number and address.",
        "Health information you or your care team add, including your health profile, appointment reasons, records, care plans and messages.",
        "Membership, employer and insurance details needed to confirm what you can access.",
        "Booking and order history. Card payments are handled by our payment provider, and we don't store your full card number.",
        "Technical information, such as sign-in activity and device type, to keep your account secure.",
      ],
    ],
  },
  {
    heading: "How we use your information",
    body: [
      "We use your information to arrange and provide the care and services you ask for, to keep you informed about your appointments and orders, to confirm your cover, to keep your account secure and to meet our legal and clinical duties. We use health information only to provide your health and care, or where you have given your explicit consent.",
    ],
  },
  {
    heading: "Who we share it with",
    body: [
      [
        "Clinicians and care professionals involved in your care, in line with the sharing choices you set.",
        "Your insurer or employer, only as much as is needed to confirm your cover or access. We don't share your clinical records with your employer.",
        "Trusted suppliers, such as hosting and payment providers, who act on our instructions under contract.",
      ],
      "We never sell your personal information.",
    ],
  },
  {
    heading: "Keeping your information safe",
    body: [
      "We protect your information with access controls and encryption, and only people who need it to do their job can see it. We keep health records for as long as the law and clinical guidance require, and other information only for as long as we need it.",
    ],
  },
  {
    heading: "Your rights",
    body: [
      "You can ask to see the information we hold about you, correct it, or ask us to delete or restrict it, although we may need to keep some health records by law. You can withdraw consent at any time in Privacy & permissions in your account. If you're unhappy with how we use your information, contact us first. You also have the right to complain to the Information Commissioner's Office (ico.org.uk).",
    ],
  },
  {
    heading: "Contact us",
    body: [
      `To make a privacy request or ask a question about this notice, go to Help & support in your account and choose Contact support, or email ${SUPPORT_EMAIL}.`,
    ],
  },
]

export default function PrivacyNoticePage() {
  return (
    <LegalPage
      title="Privacy notice"
      summary="How LifeCome Health collects, uses and protects your information."
      updated={`November 2026 · Version ${PRIVACY_NOTICE_VERSION}`}
      sections={SECTIONS}
    />
  )
}
