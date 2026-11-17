"use client" // Error boundaries must be Client Components

import { useEffect } from "react"
import { TriangleAlert } from "lucide-react"
import { StatusPage } from "@/components/common/StatusPage"
import { ROUTES } from "@/lib/constants"

export default function PortalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="px-4">
      <StatusPage
        icon={TriangleAlert}
        eyebrow="Something went wrong"
        title="This page didn't load"
        description="Please try again. If it keeps happening, go back to Home or contact support."
        primary={{ label: "Try again", onClick: retry }}
        secondary={{ label: "Back to Home", href: ROUTES.PORTAL.DASHBOARD }}
      />
    </div>
  )
}
