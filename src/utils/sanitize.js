/**
 * Input sanitization helpers to strip HTML, scripts, and unsafe schemes.
 * All user-entered strings pass through these functions before state storage.
 */

const SCRIPT_STYLE_REGEX = /<(script|style)[^>]*>[\s\S]*?<\/\1>/gi;
const HTML_TAG_REGEX = /<[^>]*>/g;
const UNSAFE_URI_REGEX = /\b(javascript|vbscript|data):/gi;

function stripControlChars(input) {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) {
      out += input[i];
    }
  }
  return out;
}

/**
 * Sanitize plain text by stripping HTML/script tags, unsafe URI schemes,
 * and control characters while normalizing whitespace.
 *
 * @param {unknown} value - Raw user input.
 * @param {number} [maxLength=2000] - Maximum permitted character length.
 * @returns {string} Sanitized plain text.
 */
export function sanitizeText(value, maxLength = 2000) {
  if (value === null || value === undefined) return '';
  const str = stripControlChars(String(value))
    .replace(SCRIPT_STYLE_REGEX, ' ')
    .replace(HTML_TAG_REGEX, ' ')
    .replace(UNSAFE_URI_REGEX, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (maxLength > 0 && str.length > maxLength) {
    return str.slice(0, maxLength).trim();
  }
  return str;
}

/**
 * Sanitize multi-line document text while preserving line breaks for OCR parsing.
 *
 * @param {unknown} value - Raw pasted or uploaded document text.
 * @param {number} [maxLength=25000] - Maximum permitted character length.
 * @returns {string} Sanitized multi-line text.
 */
export function sanitizeMultilineText(value, maxLength = 25000) {
  if (value === null || value === undefined) return '';
  const str = stripControlChars(String(value))
    .replace(SCRIPT_STYLE_REGEX, ' ')
    .replace(HTML_TAG_REGEX, ' ')
    .replace(UNSAFE_URI_REGEX, '')
    .replace(/\r\n/g, '\n')
    .trim();

  if (maxLength > 0 && str.length > maxLength) {
    return str.slice(0, maxLength).trim();
  }
  return str;
}

/**
 * Normalize and sanitize an email address.
 *
 * @param {unknown} email - Raw email input.
 * @returns {string} Lowercased sanitized email string.
 */
export function sanitizeEmail(email) {
  return sanitizeText(email, 160).toLowerCase().replace(/\s+/g, '');
}

/**
 * Parse and clamp a non-negative integer monetary value (in INR).
 *
 * @param {unknown} amount - Raw numeric or string value.
 * @returns {number} Non-negative finite integer.
 */
export function sanitizeAmount(amount) {
  if (typeof amount === 'number' && Number.isFinite(amount)) {
    return Math.max(0, Math.round(amount));
  }
  const cleaned = String(amount ?? '').replace(/[^\d.]/g, '');
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed);
}
