import type { Metadata } from "next"
import { MenopauseCare } from "@/components/portal/booking/MenopauseCare"

export const metadata: Metadata = { title: "Menopause Care | LifeCome Health" }

export default function MenopauseCarePage() {
  return <MenopauseCare />
}
