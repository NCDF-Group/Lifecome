import type { Metadata } from "next"
import { CareHome } from "@/components/portal/services/care/CareHome"

export const metadata: Metadata = { title: "Professional care | LifeCome Health" }

export default function CarePage() {
  return <CareHome />
}
