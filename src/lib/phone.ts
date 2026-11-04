/** "07700 900-123" → "07700900123" */
export const compactPhone = (value: string) => value.replace(/[\s()-]/g, "")

/** Any UK number, mobile or landline, once compacted: 07700900123 or +447700900123 */
export const UK_PHONE = /^(?:\+44|0)\d{9,10}$/

export const UK_MOBILE_MESSAGE = "Enter a UK mobile number, like 07700 900123."

/**
 * A UK mobile number in any usual form - "07700 900123", "7700 900123", "+44 7700 900123",
 * "+44 (0)7700 900123" or "447700900123" - as "+447700900123". Null if it isn't a UK mobile.
 * Matches the backend's rule (common/validation/uk-phone.ts).
 */
export function toUkMobile(value: string): string | null {
  const match = /^(?:\+?440?|0)?(7\d{9})$/.exec(compactPhone(value))
  return match ? `+44${match[1]}` : null
}
