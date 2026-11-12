import type { Metadata } from "next"
import { RequestReturn } from "@/components/portal/services/wellbeing/shop/ShopOrders"

export const metadata: Metadata = { title: "Request a return | LifeCome Health" }

export default async function RequestReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <RequestReturn id={id} />
}
