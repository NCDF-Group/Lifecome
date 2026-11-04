import type { Metadata } from "next"
import { CareServicesList } from "@/components/portal/services/care/CareServices"

export const metadata: Metadata = { title: "Care services | LifeCome Health" }

export default function CareServicesPage() {
  return <CareServicesList />
}
