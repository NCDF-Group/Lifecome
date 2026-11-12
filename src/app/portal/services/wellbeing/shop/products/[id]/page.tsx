import type { Metadata } from "next"
import { ProductDetail } from "@/components/portal/services/wellbeing/shop/ShopBrowse"

export const metadata: Metadata = { title: "Product | LifeCome Health" }

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ProductDetail id={id} />
}
