// Shared class names. They live outside ui.tsx because that is a client module, and a value
// imported from a client module into a Server Component arrives as a reference, not a string.

export const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0062F5] focus-visible:ring-offset-2"

/** The full-width blue button that ends a form, e.g. "Save preferences". */
export const PRIMARY_BUTTON =
  "w-full min-h-[52px] rounded-xl bg-[#0062F5] hover:bg-[#0052cc] text-white text-base sm:text-[17px] font-semibold shadow-sm shadow-blue-600/20 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0062F5] focus-visible:ring-offset-2"
