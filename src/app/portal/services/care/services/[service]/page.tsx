import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CareServiceDetail } from "@/components/portal/services/care/CareServices"
import { CARE_SERVICES, findCareService } from "@/lib/care"

type Props = { params: Promise<{ service: string }> }

export function generateStaticParams() {
  return CARE_SERVICES.map((service) => ({ service: service.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = findCareService((await params).service)
  return { title: `${service?.title ?? "Care services"} | LifeCome Health` }
}

export default async function CareServicePage({ params }: Props) {
  const service = findCareService((await params).service)
  if (!service) notFound()
  return <CareServiceDetail service={service} />
}
