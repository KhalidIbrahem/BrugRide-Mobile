const PHONE_CHARS_RE = /^[+0-9 ()./-]{7,50}$/;
const REPEATED_DIGIT_RUN_RE = /(\d)\1{6,}/;
const FAKE_PHONE_SEQUENCES = ['12345678', '01234567', '98765432', '87654321'];

/**
 * Validates that a customer/driver phone number contains 7 to 15 real digits,
 * uses only standard phone characters, and is not an obvious fake sequence.
 */
export function isValidPhone(phone: string): boolean {
  if (typeof phone !== 'string') return false;
  const trimmed = phone.trim();
  if (!PHONE_CHARS_RE.test(trimmed)) return false;
  if (trimmed.slice(1).includes('+')) return false;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return false;
  if (REPEATED_DIGIT_RUN_RE.test(digits)) return false;
  if (FAKE_PHONE_SEQUENCES.some((seq) => digits.includes(seq))) return false;

  return true;
}

/**
 * Sanitizes a phone number before passing it to `tel:`, `sms:`, or `wa.me/` URIs.
 * Strips everything except an optional leading `+` and digits `0-9`, preventing
 * URI/DTMF injection via `*`, `#`, `?`, `&`, `;`, `,`, etc.
 * Returns null if the resulting digit count is outside 6..15.
 */
export function sanitizeDialNumber(phone?: string | null): string | null {
  if (typeof phone !== 'string') return null;
  const trimmed = phone.trim();
  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 6 || digits.length > 15) return null;
  return hasLeadingPlus ? `+${digits}` : digits;
}
