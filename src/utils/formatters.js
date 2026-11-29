/**
 * Formatting helpers for currency, dates, hashes, and status badges.
 */

/**
 * Format an INR amount in Indian numbering format with LPA helper.
 *
 * @param {number} amount - Amount in INR.
 * @param {boolean} [compactLpa=false] - Whether to render in LPA (Lakhs Per Annum).
 * @returns {string} Formatted currency string.
 */
export function formatINR(amount, compactLpa = false) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return '₹0';
  if (compactLpa) {
    return `₹${(num / 100000).toFixed(2)} LPA`;
  }
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

/**
 * Convert INR rupees to Lakhs Per Annum numeric value for chart axes.
 *
 * @param {number} amount - Amount in INR.
 * @returns {number} Value in LPA rounded to 2 decimals.
 */
export function toLpa(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Number((num / 100000).toFixed(2));
}

/**
 * Shorten a 64-character SHA-256 hash for compact table display.
 *
 * @param {string} hash - Full hex hash.
 * @param {number} [edge=8] - Characters to preserve at each end.
 * @returns {string} Truncated hash string.
 */
export function shortHash(hash, edge = 8) {
  const str = String(hash || '');
  if (str.length <= edge * 2 + 3) return str;
  return `${str.slice(0, edge)}...${str.slice(-edge)}`;
}

/**
 * Format an ISO timestamp into a readable IST/local date-time string.
 *
 * @param {string} iso - ISO-8601 date string.
 * @returns {string} Formatted date-time label.
 */
export function formatTimestamp(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Return Tailwind badge styling classes for verification and lifecycle statuses.
 *
 * @param {string} status - Status label.
 * @returns {string} Tailwind class string.
 */
export function getBadgeClasses(status) {
  const normalized = String(status || '').toLowerCase();
  if (
    normalized === 'verified' ||
    normalized === 'accepted' ||
    normalized === 'joined' ||
    normalized === 'appeal approved (reinstated)' ||
    normalized === 'dismissed'
  ) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (
    normalized === 'pending verification' ||
    normalized === 'under investigation' ||
    normalized === 'offered' ||
    normalized === 'appeal submitted'
  ) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (
    normalized === 'rejected' ||
    normalized === 'blacklisted' ||
    normalized === 'declined' ||
    normalized === 'withdrawn' ||
    normalized === 'appeal rejected'
  ) {
    return 'bg-rose-50 text-rose-800 border-rose-200';
  }
  if (normalized === 'expired') {
    return 'bg-slate-100 text-slate-700 border-slate-300';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

/**
 * Download a tamper-evident cryptographic verification certificate for an offer.
 *
 * @param {object} offer - Verified or tracked offer record.
 */
export function downloadOfferCertificate(offer) {
  if (!offer) return;
  const lines = [
    'VERIOFFER — CRYPTOGRAPHIC OFFER VERIFICATION RECORD',
    `Offer ID: ${offer.offerId}`,
    `Company: ${offer.company} (${offer.companyDomain || 'unverified'})`,
    `Role: ${offer.role}`,
    `Candidate: ${offer.candidateName} (${offer.candidateEmail})`,
    `Verification Status: ${offer.verificationStatus}`,
    `Lifecycle Status: ${offer.lifecycleStatus}`,
    `Total CTC: ${formatINR(offer.totalCtc)} (Fixed: ${formatINR(offer.fixedPay)}, Variable: ${formatINR(offer.variablePay)})`,
    `SHA-256 Document Fingerprint: ${offer.documentHash}`,
    `Issued At: ${offer.issuedAt}`
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${offer.offerId}_VeriOffer_Record.txt`;
  anchor.click();
  URL.revokeObjectURL(url);
}
