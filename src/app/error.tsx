"use client" // Error boundaries must be Client Components

import { useEffect } from "react"
import { TriangleAlert } from "lucide-react"
import { BrandLogo } from "@/components/common/BrandLogo"
import { StatusPage } from "@/components/common/StatusPage"
import { ROUTES } from "@/lib/constants"

export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex-1 flex flex-col items-center px-4 py-10">
      <BrandLogo variant="health" href={ROUTES.HOME} />
      <StatusPage
        icon={TriangleAlert}
        eyebrow="Something went wrong"
        title="This page didn't load"
        description="Please try again in a moment."
        primary={{ label: "Try again", onClick: retry }}
        secondary={{ label: "Go to the homepage", href: ROUTES.HOME }}
      />
    </main>
  )
}
