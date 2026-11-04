import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CoverCategoryDetail } from "@/components/portal/services/insurance/InsuranceHome"
import { COVER_CATEGORIES, findCoverCategory } from "@/lib/insurance"

type Props = { params: Promise<{ category: string }> }

export function generateStaticParams() {
  return COVER_CATEGORIES.map((category) => ({ category: category.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = findCoverCategory((await params).category)
  return { title: `${category?.title ?? "Explore cover"} | LifeCome Health` }
}

export default async function CoverCategoryPage({ params }: Props) {
  const category = findCoverCategory((await params).category)
  if (!category) notFound()
  return <CoverCategoryDetail category={category} />
}
