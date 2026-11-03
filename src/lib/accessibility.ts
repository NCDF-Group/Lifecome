// Display preferences are remembered on this device and applied as attributes on <html>,
// which globals.css and dark-theme.css read. The inline script in the root layout applies
// them before the first paint, so the page never flashes at the wrong size or colour.

export type Appearance = "light" | "dark" | "system"
export type TextSize = "small" | "default" | "large"

export const APPEARANCE_KEY = "lifecome_appearance"
export const TEXT_SIZE_KEY = "lifecome_text_size"
export const REDUCE_MOTION_KEY = "lifecome_reduce_motion"

export const THEME_ATTRIBUTE = "data-theme"
/** Only set for "small" and "large"; the default size has no attribute */
export const TEXT_SIZE_ATTRIBUTE = "data-text-size"
export const REDUCE_MOTION_ATTRIBUTE = "data-reduce-motion"

export const DARK_QUERY = "(prefers-color-scheme: dark)"

/** Runs in <head> before the page paints. */
export const ACCESSIBILITY_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage;var a=s.getItem("${APPEARANCE_KEY}");var dark=a==="dark"||(a==="system"&&matchMedia("${DARK_QUERY}").matches);d.setAttribute("${THEME_ATTRIBUTE}",dark?"dark":"light");var t=s.getItem("${TEXT_SIZE_KEY}");if(t==="small"||t==="large")d.setAttribute("${TEXT_SIZE_ATTRIBUTE}",t);if(s.getItem("${REDUCE_MOTION_KEY}")==="on")d.setAttribute("${REDUCE_MOTION_ATTRIBUTE}","")}catch(e){}})()`
