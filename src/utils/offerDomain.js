import { CANDIDATE_DIRECTORY } from '../data/seedData';
import { detectDuplicateOffer } from './aiEngine';
import { generateOfferHash, generateUniqueOfferId } from './crypto';
import { sanitizeAmount, sanitizeEmail, sanitizeText } from './sanitize';

export const ALLOWED_LIFECYCLE_STATUSES = [
  'Offered',
  'Accepted',
  'Declined',
  'Withdrawn',
  'Joined'
];

/**
 * Construct a normalized offer record from candidate AI scanner results.
 *
 * @param {object} scanResult - Output from `analyzeOfferWithOptionalAI`.
 * @param {object} currentUser - Authenticated user session.
 * @param {Array<object>} existingOffers - Current offers in registry.
 * @returns {{offer: object, duplicateCheck: object}}
 */
export function buildScannedOfferRecord(scanResult, currentUser, existingOffers) {
  const parsed = scanResult.parsed;
  const candidateEmail = sanitizeEmail(parsed.candidateEmail || currentUser.email);
  const candidateName = sanitizeText(parsed.candidateName || currentUser.name, 100);
  const existingIds = existingOffers.map((o) => o.offerId);
  const candidateOfferId =
    sanitizeText(parsed.offerId, 32).toUpperCase() || generateUniqueOfferId(existingIds);

  const duplicateCheck = detectDuplicateOffer(
    {
      offerId: candidateOfferId,
      candidateEmail,
      company: parsed.company,
      role: parsed.role,
      documentHash: scanResult.documentHash
    },
    existingOffers
  );

  const offer = {
    offerId: duplicateCheck.matchedOfferIds.includes(candidateOfferId)
      ? generateUniqueOfferId(existingIds)
      : candidateOfferId,
    candidateId: currentUser.id || 'CAND-CUSTOM',
    candidateName,
    candidateEmail,
    company: sanitizeText(parsed.company, 100),
    companyDomain: parsed.hrEmail?.includes('@') ? parsed.hrEmail.split('@')[1] : '',
    organizationVerified: false,
    role: sanitizeText(parsed.role, 100),
    totalCtc: sanitizeAmount(parsed.totalCtc),
    fixedPay: sanitizeAmount(parsed.fixedPay),
    variablePay: sanitizeAmount(parsed.variablePay),
    joiningDate: sanitizeText(parsed.joiningDate, 32) || '2026-07-01',
    hrEmail: sanitizeEmail(parsed.hrEmail),
    verificationStatus: 'Pending Verification',
    lifecycleStatus: 'Offered',
    consentCompetingCheck: false,
    consentSalaryShare: false,
    isDuplicateAlert: duplicateCheck.isDuplicate,
    duplicateOf: duplicateCheck.matchedOfferIds[0] || null,
    riskScore: Number(scanResult.riskScore || 0),
    flags: Array.isArray(scanResult.flags) ? scanResult.flags : [],
    documentHash: scanResult.documentHash,
    issuedAt: new Date().toISOString(),
    source: 'Candidate Uploaded'
  };

  return { offer, duplicateCheck };
}

/**
 * Create a SHA-256 signed official HR offer record.
 *
 * @param {object} form - HR offer issuance inputs.
 * @param {object} currentUser - Authenticated HR session.
 * @param {Array<object>} existingOffers - Current offers in registry.
 * @returns {Promise<object|null>} Signed offer record or null if invalid.
 */
export async function buildOfficialOfferRecord(form, currentUser, existingOffers) {
  const candidateEmail = sanitizeEmail(form.candidateEmail);
  const directoryMatch = CANDIDATE_DIRECTORY.find((c) => c.email === candidateEmail);
  const candidateName =
    sanitizeText(form.candidateName, 100) || directoryMatch?.name || 'Campus Candidate';
  const company = sanitizeText(form.company || currentUser.company, 100);
  const role = sanitizeText(form.role, 100);
  const totalCtc = sanitizeAmount(form.totalCtc);
  const fixedPay = sanitizeAmount(form.fixedPay);
  const variablePay = sanitizeAmount(form.variablePay);
  const joiningDate = sanitizeText(form.joiningDate, 32) || '2026-07-01';

  if (!candidateEmail || !company || !role || totalCtc <= 0) {
    return null;
  }

  const offerId = generateUniqueOfferId(existingOffers.map((o) => o.offerId));
  const documentHash = await generateOfferHash({
    offerId,
    candidateEmail,
    company,
    role,
    totalCtc,
    fixedPay,
    variablePay,
    joiningDate,
    hrEmail: currentUser.email,
    documentText: `OFFICIAL:${offerId}:${company}:${role}:${totalCtc}`
  });

  return {
    offerId,
    candidateId: directoryMatch?.id || `CAND-${offerId.slice(-4)}`,
    candidateName,
    candidateEmail,
    company,
    companyDomain: currentUser.domain || 'flipkart.com',
    organizationVerified: true,
    role,
    totalCtc,
    fixedPay,
    variablePay,
    joiningDate,
    hrEmail: currentUser.email,
    verificationStatus: 'Verified',
    lifecycleStatus: 'Offered',
    consentCompetingCheck: false,
    consentSalaryShare: false,
    isDuplicateAlert: false,
    duplicateOf: null,
    riskScore: 4,
    flags: [],
    documentHash,
    issuedAt: new Date().toISOString(),
    source: 'HR Issued'
  };
}

/**
 * Evaluate consent-gated competing offer visibility for HR/Admin lookup.
 *
 * @param {string} query - Candidate email, ID, or name query.
 * @param {string} role - Active user role.
 * @param {Array<object>} offers - Registry offers.
 * @returns {object} Consent-filtered competing offer report.
 */
export function evaluateCompetingOffersQuery(query, role, offers) {
  if (role !== 'hr' && role !== 'admin') {
    return {
      authorized: false,
      error: 'HR or Admin authorization required.',
      results: []
    };
  }

  const q = sanitizeText(query, 140).toLowerCase();
  if (!q) {
    return { authorized: true, candidate: null, results: [], hasAnyLocked: false };
  }

  const matchedOffers = offers.filter(
    (o) =>
      o.candidateEmail.toLowerCase() === q ||
      o.candidateId.toLowerCase() === q ||
      o.candidateName.toLowerCase().includes(q)
  );

  if (matchedOffers.length === 0) {
    return { authorized: true, candidate: null, results: [], hasAnyLocked: false };
  }

  const candidate = {
    candidateId: matchedOffers[0].candidateId,
    candidateName: matchedOffers[0].candidateName,
    candidateEmail: matchedOffers[0].candidateEmail
  };

  const results = matchedOffers.map((o) => {
    if (!o.consentCompetingCheck) {
      return {
        offerId: o.offerId,
        locked: true,
        statusMessage: 'Restricted by Candidate Privacy'
      };
    }
    return {
      offerId: o.offerId,
      locked: false,
      company: o.company,
      role: o.role,
      verificationStatus: o.verificationStatus,
      lifecycleStatus: o.lifecycleStatus,
      salaryAuthorized: Boolean(o.consentSalaryShare),
      totalCtc: o.consentSalaryShare ? o.totalCtc : null,
      fixedPay: o.consentSalaryShare ? o.fixedPay : null,
      variablePay: o.consentSalaryShare ? o.variablePay : null
    };
  });

  return {
    authorized: true,
    candidate,
    results,
    hasAnyLocked: results.some((r) => r.locked)
  };
}

/**
 * Return public verification metadata strictly stripped of candidate PII and salary.
 *
 * @param {string} query - Offer ID or SHA-256 hash.
 * @param {Array<object>} offers - Registry offers.
 * @returns {object|null} Sanitized public verification record.
 */
export function formatPublicOfferLookup(query, offers) {
  const q = sanitizeText(query, 128).trim();
  if (!q) return null;
  const lower = q.toLowerCase();
  const match = offers.find(
    (o) => o.offerId.toLowerCase() === lower || o.documentHash.toLowerCase() === lower
  );
  if (!match) return { found: false, query: q };

  return {
    found: true,
    offerId: match.offerId,
    company: match.company,
    companyDomain: match.companyDomain,
    organizationVerified: Boolean(match.organizationVerified),
    verificationStatus: match.verificationStatus,
    documentHash: match.documentHash,
    issuedAt: match.issuedAt,
    integrityValid: /^[a-f0-9]{64}$/i.test(match.documentHash || '')
  };
}
