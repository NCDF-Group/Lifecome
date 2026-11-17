import { SearchX } from "lucide-react"
import { BrandLogo } from "@/components/common/BrandLogo"
import { StatusPage } from "@/components/common/StatusPage"
import { ROUTES } from "@/lib/constants"

export default function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center px-4 py-10">
      <BrandLogo variant="health" href={ROUTES.HOME} />
      <StatusPage
        icon={SearchX}
        eyebrow="Page not found"
        title="We can't find that page"
        description="The link may be out of date, or the page may have moved."
        primary={{ label: "Go to the homepage", href: ROUTES.HOME }}
        secondary={{ label: "Sign in", href: ROUTES.AUTH.LOGIN }}
      />
    </main>
  )
}
