import { Suspense } from "react"
import type { Metadata } from "next"
import { ReturnSent } from "@/components/portal/services/wellbeing/shop/ShopOrders"

export const metadata: Metadata = { title: "Return request received | LifeCome Health" }

export default async function ReturnSentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (<Suspense><ReturnSent id={id} /></Suspense>)
}
