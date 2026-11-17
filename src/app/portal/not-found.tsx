import { SearchX } from "lucide-react"
import { StatusPage } from "@/components/common/StatusPage"
import { ROUTES } from "@/lib/constants"

export default function PortalNotFound() {
  return (
    <div className="px-4">
      <StatusPage
        icon={SearchX}
        eyebrow="Page not found"
        title="We can't find that page"
        description="The link may be out of date, or the page may have moved. Everything in your account is still available from Home."
        primary={{ label: "Back to Home", href: ROUTES.PORTAL.DASHBOARD }}
        secondary={{ label: "Help & support", href: ROUTES.PORTAL.HELP }}
      />
    </div>
  )
}
