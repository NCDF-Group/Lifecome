import { notFound } from "next/navigation"

// An address inside the portal that no page uses shows the portal's "page not found",
// inside the signed-in shell, instead of the public site's
export default function PortalUnknownPage() {
  notFound()
}
