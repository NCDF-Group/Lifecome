import type { Metadata } from "next"
import { NewMessageForm } from "@/components/portal/messages/NewMessageForm"
import { getTeam, isTopic } from "@/lib/messaging"

export const metadata: Metadata = { title: "New message | LifeCome Health" }

const APPOINTMENT_TOPICS = new Set(["online_appointment", "clinic_visit", "follow_up"])
const SUBJECT_MAX_LENGTH = 120

// Other pages link here pre-filled, e.g. ?team=gp&topic=online_appointment from an appointment,
// or with a subject, e.g. a results discussion about a test
export default async function NewMessagePage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string; topic?: string; subject?: string }>
}) {
  const { team, topic, subject } = await searchParams
  const initialTopic = isTopic(topic) ? topic : null
  const givenSubject = subject?.trim().slice(0, SUBJECT_MAX_LENGTH) ?? ""
  return (
    <NewMessageForm
      initialTeam={getTeam(team)?.id ?? "gp"}
      initialTopic={initialTopic}
      initialSubject={givenSubject || (initialTopic && APPOINTMENT_TOPICS.has(initialTopic) ? "A question about my appointment" : "")}
    />
  )
}
