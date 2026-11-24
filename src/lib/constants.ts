// ─── API & App Constants ────────────────────────────────────────────────────

export const APP_NAME = "LifeCome Health"
export const APP_DESCRIPTION =
  "GP appointments, everyday wellbeing, professional care and insurance support — connected around you."

/** The public website's address, used for the sitemap and robots.txt. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.lifecomelive.com").replace(/\/+$/, "")

/** Full backend base URL, including `/api/v1`, supplied when the live endpoint is known. */
/** Public support inbox, for anyone who can't use the in-app messages (e.g. locked out of their account) */
export const SUPPORT_EMAIL = "support@lifecomelive.com"

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "") ?? ""

// ─── Route Paths ────────────────────────────────────────────────────────────

export const ROUTES = {
  // Public
  HOME: "/",
  GP_CARE: "/gp-care",
  CLINIC_APPOINTMENTS: "/clinic-appointments",
  WELLBEING: "/wellbeing",
  PROFESSIONAL_CARE: "/professional-care",
  INSURANCE: "/insurance",
  TERMS: "/terms",
  PRIVACY: "/privacy",
  // Signed-out versions of the portal's help pages; the proxy sends signed-in patients to the portal ones
  HELP: "/help",
  ACCESSIBILITY: "/accessibility",
  URGENT_HELP: "/urgent-help",

  // Auth
  AUTH: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: "/auth/reset-password",
  },

  // Protected Patient Portal
  PORTAL: {
    DASHBOARD: "/portal/dashboard",
    SERVICES: "/portal/services",
    WELLBEING: "/portal/services/wellbeing",
    CARE: "/portal/services/care",
    TESTS: "/portal/services/tests",
    MY_TESTS: "/portal/services/tests/my-tests",
    GENERAL_HEALTH_CHECK: "/portal/services/tests/general-health",
    DIABETES_CHOLESTEROL_CHECK: "/portal/services/tests/diabetes-cholesterol",
    BLOOD_URINE_TESTS: "/portal/services/tests/blood-urine",
    HEART_BREATHING_CHECK: "/portal/services/tests/heart-breathing",
    SEXUAL_HEALTH_CHECK: "/portal/services/tests/sexual-health",
    SEXUAL_HEALTH_ADVICE: "/portal/services/tests/sexual-health/advice",
    SEXUAL_HEALTH_PRIVACY: "/portal/services/tests/sexual-health/privacy",
    PAYMENT_AND_COVER: "/portal/payment-and-cover",
    PAYMENT_METHODS: "/portal/profile/payment-methods",
    // INSURANCE PAUSED: these pages are hidden (see PAUSED_PATHS in src/proxy.ts) but kept for when insurance returns
    INSURANCE: "/portal/services/insurance",
    INSURANCE_EXPLORE: "/portal/services/insurance/explore",
    INSURANCE_ENQUIRY: "/portal/services/insurance/enquiry",
    INSURANCE_ENQUIRY_SENT: "/portal/services/insurance/enquiry/sent",
    INSURANCE_LINK: "/portal/services/insurance/link",
    INSURANCE_LINKED: "/portal/services/insurance/link/done",
    INSURANCE_POLICIES: "/portal/services/insurance/policies",
    INSURANCE_CHECK_COVER: "/portal/services/insurance/check-cover",
    CARE_SERVICES: "/portal/services/care/services",
    SHOP: "/portal/services/wellbeing/shop",
    SHOP_BASKET: "/portal/services/wellbeing/shop/basket",
    SHOP_CHECKOUT: "/portal/services/wellbeing/shop/checkout",
    SHOP_ORDERS: "/portal/services/wellbeing/shop/orders",
    CARE_REQUEST: "/portal/services/care/request",
    CARE_REQUEST_SENT: "/portal/services/care/request/sent",
    MY_CARE_REQUEST: "/portal/services/care/my-request",
    CARE_ASSESSMENT: "/portal/services/care/my-request/assessment",
    CARE_PROPOSAL: "/portal/services/care/my-request/proposal",
    CARE_AGREEMENT: "/portal/services/care/my-request/proposal/agreement",
    CARE_PLAN: "/portal/services/care/plan",
    CARE_VISITS: "/portal/services/care/visits",
    CARE_TEAM: "/portal/services/care/team",
    APPOINTMENTS: "/portal/appointments",
    BOOK: "/portal/book",
    BOOK_ONLINE_GP: "/portal/book/online",
    BOOK_CLINIC_GP: "/portal/book/clinic",
    MENOPAUSE_CARE: "/portal/book/menopause",
    MENOPAUSE_ASSESSMENT: "/portal/book/menopause/assessment",
    MESSAGES: "/portal/messages",
    NEW_MESSAGE: "/portal/messages/new",
    NOTIFICATIONS: "/portal/notifications",
    RECORDS: "/portal/records",
    RECORD_UPDATES: "/portal/records/updates",
    CONSULTATION_NOTES: "/portal/records/consultations",
    PRESCRIPTIONS: "/portal/records/prescriptions",
    REFERRALS: "/portal/records/referrals",
    TEST_RESULTS: "/portal/records/results",
    MENOPAUSE_CARE_PLAN: "/portal/records/menopause",
    CARE_PLANS: "/portal/care-plans",
    PROFILE: "/portal/profile",
    PRIVACY_SETTINGS: "/portal/profile/privacy",
    HELP: "/portal/profile/help",
    CONTACT_SUPPORT: "/portal/profile/help/contact",
    INSURANCE_SUPPORT: "/portal/profile/help/insurance",
    SUPPORT_SENT: "/portal/profile/help/contact/sent",
    ACCESSIBILITY: "/portal/profile/accessibility",
    CANCELLATION_TERMS: "/portal/cancellation-terms",
    URGENT_HELP: "/portal/urgent-help",
  },
} as const

// ─── Auth ────────────────────────────────────────────────────────────────────

export const TOKEN_COOKIE_NAME = "lifecome_access_token"
export const REFRESH_COOKIE_NAME = "lifecome_refresh_token"
export const SESSION_MAX_AGE = 60 * 60 * 12 // 12 hours in seconds; the API sends the real value

// ─── Session timeout ─────────────────────────────────────────────────────────
// The API owns the idle timeout and returns it at sign-in; this is only the fallback.
export const DEFAULT_IDLE_TIMEOUT_SECONDS = 15 * 60
/** How long before the timeout the "are you still there?" warning appears. */
export const SESSION_WARNING_SECONDS = 2 * 60
export const SESSION_TIMEOUT_KEY = "lifecome_idle_timeout_seconds"
/** Shared by every open tab, so activity in one keeps the others signed in too. */
export const LAST_ACTIVITY_KEY = "lifecome_last_activity"
/** When the API last restarted the idle timeout (sign-in or refresh), shared across tabs. */
export const LAST_SERVER_TOUCH_KEY = "lifecome_last_server_touch"
export const LOGOUT_PATH = "/identity/logout"
/** API error code for a session ended by the idle timeout. */
export const SESSION_TIMEOUT_CODE = "SESSION_TIMEOUT"

// ─── Consent ─────────────────────────────────────────────────────────────────
/**
 * Version of the privacy notice a consent is recorded against. It must match the notice
 * the backend holds, so confirm it with the backend team before go-live.
 */
export const PRIVACY_NOTICE_VERSION = process.env.NEXT_PUBLIC_PRIVACY_NOTICE_VERSION?.trim() || "1.0"

// ─── User Roles──────────────────────────────────────────────────────────────

export const USER_ROLES = {
  PATIENT: "patient",
} as const

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES]
