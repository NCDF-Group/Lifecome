import type { Metadata } from "next"
import { ShopHome } from "@/components/portal/services/wellbeing/shop/ShopBrowse"

export const metadata: Metadata = { title: "Wellbeing Shop | LifeCome Health" }

export default function ShopPage() {
  return <ShopHome />
}
