// Shared class names. They live outside ui.tsx because that is a client module, and a value
// imported from a client module into a Server Component arrives as a reference, not a string.

export const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0062F5] focus-visible:ring-offset-2"

/**
 * Buttons fill the width on phones. On larger screens they fit their label, as on a website, except
 * inside a form card or side panel, which use FULL_WIDTH_BUTTONS. `action-button` is how those find them.
 */
export const BUTTON_WIDTH = "action-button w-full sm:w-fit sm:min-w-[240px]"

/** Puts the buttons inside back to the full width, e.g. in a form card or a side panel. */
export const FULL_WIDTH_BUTTONS = "sm:[&_.action-button]:w-full sm:[&_.action-button]:min-w-0"

/** Lists of cards: one column on phones, two side by side from tablet width. */
export const CARD_GRID = "grid gap-3 sm:gap-4 md:grid-cols-2"

/** The blue button that ends a form, e.g. "Save preferences". */
export const PRIMARY_BUTTON =
  "action-button w-full sm:w-fit sm:min-w-[240px] sm:px-8 min-h-[52px] rounded-xl bg-[#0062F5] hover:bg-[#0052cc] text-white text-base sm:text-[17px] font-semibold shadow-sm shadow-blue-600/20 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0062F5] focus-visible:ring-offset-2"
