import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { TOKEN_COOKIE_NAME } from "@/lib/constants"

const DASHBOARD_PATH = "/portal/dashboard"

// Routes that require patient authentication. Onboarding and welcome run after the
// email is verified, so they belong to the signed-in session rather than the guest flow.
const PROTECTED_PREFIXES = ["/portal", "/auth/onboarding", "/auth/welcome"]

// Guest-only authentication paths; a signed-in patient is sent to the dashboard
const GUEST_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-2fa",
  "/auth/verify-email",
]

// Public landing pages; a signed-in patient stays inside the portal instead
const LANDING_PATHS = [
  "/",
  "/gp-care",
  "/gp-services",
  "/clinic-appointments",
  "/wellbeing",
  "/professional-care",
  "/tests-health-checks",
  // "/insurance", // INSURANCE PAUSED: listed in PAUSED_PATHS below instead. Uncomment to bring it back.
]

// Public help pages linked from the sign-in pages and the site footer. Signed-out visitors can
// read them; a signed-in patient is sent to the same page inside the portal.
const PORTAL_EQUIVALENTS: Record<string, string> = {
  "/help": "/portal/profile/help",
  "/accessibility": "/portal/profile/accessibility",
  "/urgent-help": "/portal/urgent-help",
}

// INSURANCE PAUSED: the public insurance page isn't offered for now; patients reach their insurance
// through Payment and Cover in the portal. These addresses show "page not found" until they return.
// Remove an entry here (and uncomment the links marked INSURANCE PAUSED across the app) to bring a page back.
const PAUSED_PATHS = [
  "/insurance",
  // Has no page yet; Payment and Cover is the way in
  "/portal/profile/membership/insurance",
]
// An address no page uses, so Next.js serves its "not found" page with a 404
const NOT_FOUND_PATH = "/__paused"

const matchesPath = (pathname: string, path: string) =>
  pathname === path || pathname.startsWith(`${path}/`)

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Ignore static assets and Next internal paths
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/brand") ||
    pathname.includes(".")
  ) {
    return NextResponse.next()
  }

  if (PAUSED_PATHS.some((path) => matchesPath(pathname, path))) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 })
  }

  const tokenCookie = request.cookies.get(TOKEN_COOKIE_NAME)?.value
  // The API owns the patient JWT signing key. The proxy only checks for a session cookie;
  // protected API requests validate the token with the backend.
  const isAuthenticated = Boolean(tokenCookie)
  const isGuestAuthPage = GUEST_AUTH_PATHS.some((path) => matchesPath(pathname, path))
  const isLandingPage = LANDING_PATHS.some((path) =>
    path === "/" ? pathname === "/" : matchesPath(pathname, path)
  )
  const isProtected = PROTECTED_PREFIXES.some((prefix) => matchesPath(pathname, prefix))

  // 1. A signed-in patient never lands back on the public site or the guest auth pages;
  // keep them inside the patient dashboard
  if ((isGuestAuthPage || isLandingPage) && isAuthenticated) {
    return NextResponse.redirect(new URL(DASHBOARD_PATH, request.url))
  }

  const portalEquivalent = PORTAL_EQUIVALENTS[pathname]
  if (portalEquivalent && isAuthenticated) {
    return NextResponse.redirect(new URL(portalEquivalent, request.url))
  }

  // 2. Protect Patient Portal routes - redirect unauthenticated users to login
  if (isProtected) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/auth/login", request.url)
      loginUrl.searchParams.set("from", pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  // Add strict healthcare security headers to response
  const response = NextResponse.next()

  response.headers.set("X-Content-Type-Options", "nosniff")
  response.headers.set("X-Frame-Options", "DENY")
  response.headers.set("X-XSS-Protection", "1; mode=block")
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")

  return response
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}
