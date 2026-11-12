import type { MessageServiceCategory, MessageTopic } from "@/types"

// Support requests travel as message threads, so each topic files to the team that handles it

export interface SupportTopic {
  id: string
  label: string
  serviceCategory: MessageServiceCategory
  topic: MessageTopic
}

export const SUPPORT_TOPICS: SupportTopic[] = [
  { id: "account", label: "Account and sign-in", serviceCategory: "support", topic: "general_support" },
  { id: "booking", label: "Bookings and payments", serviceCategory: "support", topic: "booking_payments" },
  { id: "tests", label: "Tests, health checks and results", serviceCategory: "clinical", topic: "clinical_query" },
  // INSURANCE PAUSED: the tests topic has taken its place. Uncomment to bring it back
  // { id: "insurance", label: "Insurance, cover and claims", serviceCategory: "insurance", topic: "insurance_query" },
  { id: "care", label: "Care at home", serviceCategory: "care", topic: "care_support" },
  { id: "wellbeing", label: "Wellbeing sessions and shop orders", serviceCategory: "wellbeing", topic: "wellbeing_coaching" },
  { id: "technical", label: "A problem with the app or website", serviceCategory: "support", topic: "general_support" },
  { id: "feedback", label: "Feedback or a complaint", serviceCategory: "support", topic: "general_support" },
]

const insuranceTopic = (id: string, label: string): SupportTopic => ({ id, label, serviceCategory: "insurance", topic: "insurance_query" })

export const INSURANCE_TOPICS: SupportTopic[] = [
  insuranceTopic("policy", "Policy question"),
  insuranceTopic("cover", "Checking my cover before I book"),
  insuranceTopic("new-claim", "Making a claim"),
  insuranceTopic("claim-status", "An existing claim"),
  insuranceTopic("documents", "Policy documents"),
  insuranceTopic("changes", "Changing or cancelling my policy"),
  insuranceTopic("complaint", "A complaint about my insurance"),
]

export const findTopic = (topics: SupportTopic[], id: string | null | undefined) => topics.find((topic) => topic.id === id) ?? null
