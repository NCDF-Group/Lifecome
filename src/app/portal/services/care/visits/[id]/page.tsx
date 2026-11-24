import type { Metadata } from "next"
import { CareVisitDetail } from "@/components/portal/services/care/CareVisitDetail"

export const metadata: Metadata = { title: "Your care visit | LifeCome Health" }

type Props = { params: Promise<{ id: string }> }

export default async function CareVisitPage({ params }: Props) {
  const { id } = await params
  return <CareVisitDetail id={id} />
}
