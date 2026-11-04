import type { Metadata } from "next"
import { CareTeam } from "@/components/portal/services/care/CareTeam"

export const metadata: Metadata = { title: "Your care team | LifeCome Health" }

export default function CareTeamPage() {
  return <CareTeam />
}
