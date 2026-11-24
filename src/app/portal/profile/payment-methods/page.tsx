import type { Metadata } from "next"
import { PaymentMethods } from "@/components/portal/PaymentMethods"

export const metadata: Metadata = { title: "Payment methods | LifeCome Health" }

export default async function PaymentMethodsPage({ searchParams }: { searchParams: Promise<{ setup?: string }> }) {
  const { setup } = await searchParams
  return <PaymentMethods setup={setup} />
}
