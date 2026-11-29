import { OFFICIAL_COMPANY_DOMAINS, SCANNER_DEMO_PRESETS } from '../data/scannerPresets';
import { callLiveAIProvider } from './aiClient';
import { generateOfferHash, generateUniqueOfferId } from './crypto';
import { sanitizeAmount, sanitizeEmail, sanitizeMultilineText, sanitizeText } from './sanitize';

export { OFFICIAL_COMPANY_DOMAINS, SCANNER_DEMO_PRESETS };

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'rediffmail.com',
  'proton.me',
  'protonmail.com',
  'icloud.com'
]);

const EXTRACTION_PATTERNS = {
  offerId: [/Offer\s*ID\s*[:-]\s*([A-Z0-9-]{6,24})/i, /\b(VO-\d{4}-[A-Z0-9]{4})\b/i],
  company: [/Company(?:\s*Name)?\s*[:-]\s*([^\n]+)/i, /Employer\s*[:-]\s*([^\n]+)/i],
  role: [/(?:Job\s*)?Role\s*[:-]\s*([^\n]+)/i, /Position\s*[:-]\s*([^\n]+)/i, /Designation\s*[:-]\s*([^\n]+)/i],
  totalCtc: [/Total\s*CTC\s*[:-]\s*([^\n]+)/i, /Annual\s*CTC\s*[:-]\s*([^\n]+)/i, /CTC\s*[:-]\s*([^\n]+)/i],
  fixed: [/Fixed\s*(?:Pay|Salary|Component)?\s*[:-]\s*([^\n]+)/i, /Base\s*(?:Pay|Salary)\s*[:-]\s*([^\n]+)/i],
  variable: [/Variable\s*(?:Pay|Bonus|Component)?\s*[:-]\s*([^\n]+)/i, /Performance\s*Bonus\s*[:-]\s*([^\n]+)/i],
  joiningDate: [/Joining\s*Date\s*[:-]\s*([^\n]+)/i, /Start\s*Date\s*[:-]\s*([^\n]+)/i],
  hrEmail: [/HR\s*(?:Contact\s*)?Email\s*[:-]\s*([^\s,\n]+@[^\s,\n]+)/i, /Recruiter\s*Email\s*[:-]\s*([^\s,\n]+@[^\s,\n]+)/i],
  candidateEmail: [/Candidate\s*Email\s*[:-]\s*([^\s,\n]+@[^\s,\n]+)/i],
  candidateName: [/Candidate\s*Name\s*[:-]\s*([^\n]+)/i]
};

function parseMoneyToken(rawValue) {
  if (!rawValue) return 0;
  const text = String(rawValue).trim();
  const lpaMatch = text.match(/([\d.]+)\s*lpa/i);
  if (lpaMatch) {
    const lpa = Number.parseFloat(lpaMatch[1]);
    return Number.isFinite(lpa) ? Math.round(lpa * 100000) : 0;
  }
  return sanitizeAmount(text);
}

function matchFirst(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return sanitizeText(match[1], 180);
  }
  return '';
}

/**
 * Extract structured offer fields from raw OCR or pasted offer letter text.
 *
 * @param {string} rawText - Offer letter content.
 * @returns {object} Extracted fields and signatory signal.
 */
export function extractOfferDetails(rawText) {
  const cleanText = sanitizeMultilineText(rawText);
  let company = matchFirst(cleanText, EXTRACTION_PATTERNS.company);

  if (!company) {
    const known = Object.keys(OFFICIAL_COMPANY_DOMAINS).find((name) =>
      new RegExp(`\\b${name}\\b`, 'i').test(cleanText)
    );
    if (known) company = known.charAt(0).toUpperCase() + known.slice(1);
  }

  const candidateEmail = sanitizeEmail(matchFirst(cleanText, EXTRACTION_PATTERNS.candidateEmail));
  const hrEmailRaw = matchFirst(cleanText, EXTRACTION_PATTERNS.hrEmail);
  const allEmails = cleanText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const fallbackHr = allEmails.find((e) => sanitizeEmail(e) !== candidateEmail) || '';

  return {
    offerId: matchFirst(cleanText, EXTRACTION_PATTERNS.offerId).toUpperCase(),
    company: company || 'Unknown Organization',
    role: matchFirst(cleanText, EXTRACTION_PATTERNS.role) || 'Software Engineer',
    totalCtc: parseMoneyToken(matchFirst(cleanText, EXTRACTION_PATTERNS.totalCtc)),
    fixedPay: parseMoneyToken(matchFirst(cleanText, EXTRACTION_PATTERNS.fixed)),
    variablePay: parseMoneyToken(matchFirst(cleanText, EXTRACTION_PATTERNS.variable)),
    joiningDate: matchFirst(cleanText, EXTRACTION_PATTERNS.joiningDate) || '2026-07-01',
    hrEmail: sanitizeEmail(hrEmailRaw || fallbackHr),
    candidateEmail,
    candidateName: matchFirst(cleanText, EXTRACTION_PATTERNS.candidateName),
    hasSignature:
      /(digitally\s*signed|authorized\s*signatory|digital\s*signature|verified\s*signatory|campus\s*recruiting)/i.test(
        cleanText
      )
  };
}

/**
 * Detect duplicate offers in O(n) single-pass index construction by Offer ID,
 * SHA-256 document hash, or Candidate + Company + Role composite key.
 *
 * @param {object} candidateOffer - Candidate offer fields + documentHash.
 * @param {Array<object>} existingOffers - Existing offers in platform state.
 * @returns {{isDuplicate: boolean, matchReasons: string[], matchedOfferIds: string[]}}
 */
export function detectDuplicateOffer(candidateOffer, existingOffers = []) {
  const byId = new Map();
  const byHash = new Map();
  const byComposite = new Map();

  for (const existing of existingOffers) {
    if (!existing) continue;
    const idKey = String(existing.offerId || '').trim().toUpperCase();
    const hashKey = String(existing.documentHash || '').trim();
    const compKey = [
      sanitizeEmail(existing.candidateEmail),
      sanitizeText(existing.company, 120).toLowerCase(),
      sanitizeText(existing.role, 120).toLowerCase()
    ].join('|');

    if (idKey && !byId.has(idKey)) byId.set(idKey, existing);
    if (hashKey && !byHash.has(hashKey)) byHash.set(hashKey, existing);
    if (!compKey.startsWith('|') && !byComposite.has(compKey)) byComposite.set(compKey, existing);
  }

  const matchReasons = [];
  const matchedOfferIds = new Set();

  const targetId = String(candidateOffer?.offerId || '').trim().toUpperCase();
  const targetHash = String(candidateOffer?.documentHash || '').trim();
  const targetComposite = [
    sanitizeEmail(candidateOffer?.candidateEmail),
    sanitizeText(candidateOffer?.company, 120).toLowerCase(),
    sanitizeText(candidateOffer?.role, 120).toLowerCase()
  ].join('|');

  const idMatch = targetId ? byId.get(targetId) : null;
  if (idMatch) {
    matchedOfferIds.add(idMatch.offerId);
    matchReasons.push(`Duplicate Unique Offer ID (${idMatch.offerId}) already exists in registry.`);
  }

  const hashMatch = targetHash ? byHash.get(targetHash) : null;
  if (hashMatch) {
    matchedOfferIds.add(hashMatch.offerId);
    matchReasons.push(`Exact SHA-256 document hash collision with ${hashMatch.offerId}.`);
  }

  const compMatch = !targetComposite.startsWith('|') ? byComposite.get(targetComposite) : null;
  if (compMatch) {
    matchedOfferIds.add(compMatch.offerId);
    matchReasons.push(
      `Duplicate Candidate + Company + Role record (${compMatch.company} / ${compMatch.role}) matches ${compMatch.offerId}.`
    );
  }

  return {
    isDuplicate: matchedOfferIds.size > 0,
    matchReasons: Array.from(new Set(matchReasons)),
    matchedOfferIds: Array.from(matchedOfferIds)
  };
}

/**
 * Compute deterministic AI Fraud Risk Score (0-100) and explicit red-flag diagnostics.
 *
 * @param {object} parsed - Extracted offer fields.
 * @param {string} rawText - Sanitized offer text.
 * @param {Array<object>} [existingOffers=[]] - Existing offers for benchmark comparison.
 * @param {object} [duplicateCheck] - Pre-computed duplicate detection output.
 * @returns {{riskScore: number, riskLevel: string, flags: Array<{code: string, severity: string, message: string}>}}
 */
export function evaluateOfferRiskDeterministic(parsed, rawText, existingOffers = [], duplicateCheck) {
  const flags = [];
  let score = 4;

  const hrEmail = sanitizeEmail(parsed?.hrEmail);
  const hrDomain = hrEmail.includes('@') ? hrEmail.split('@')[1] : '';
  const companyKey = sanitizeText(parsed?.company, 80).toLowerCase().replace(/[^a-z0-9]/g, '');
  const expectedDomain = OFFICIAL_COMPANY_DOMAINS[companyKey] || '';

  if (!hrDomain) {
    score += 20;
    flags.push({
      code: 'MISSING_HR_EMAIL',
      severity: 'high',
      message: 'No official HR contact email was detected in the offer letter.'
    });
  } else if (FREE_EMAIL_DOMAINS.has(hrDomain)) {
    score += 36;
    flags.push({
      code: 'SPOOFED_FREE_DOMAIN',
      severity: 'critical',
      message: `HR email uses a public webmail domain (${hrDomain}) instead of an official corporate domain.`
    });
  } else if (expectedDomain && hrDomain !== expectedDomain && !hrDomain.endsWith(`.${expectedDomain}`)) {
    score += 26;
    flags.push({
      code: 'DOMAIN_MISMATCH',
      severity: 'high',
      message: `HR domain (${hrDomain}) does not match verified corporate domain (${expectedDomain}).`
    });
  }

  const total = Number(parsed?.totalCtc || 0);
  const fixed = Number(parsed?.fixedPay || 0);
  const variable = Number(parsed?.variablePay || 0);

  if (total <= 0) {
    score += 14;
    flags.push({
      code: 'MISSING_CTC',
      severity: 'medium',
      message: 'Total CTC figure could not be parsed cleanly from the document.'
    });
  } else if (fixed > 0 && fixed + variable !== total) {
    score += 28;
    flags.push({
      code: 'CTC_MATH_MISMATCH',
      severity: 'critical',
      message: `CTC math mismatch: Fixed (₹${fixed.toLocaleString('en-IN')}) + Variable (₹${variable.toLocaleString('en-IN')}) = ₹${(fixed + variable).toLocaleString('en-IN')} ≠ Total CTC (₹${total.toLocaleString('en-IN')}).`
    });
  }

  if (!parsed?.hasSignature) {
    score += 16;
    flags.push({
      code: 'MISSING_SIGNATURE',
      severity: 'medium',
      message: 'No authorized digital signature or signatory verification block detected.'
    });
  }

  const roleLower = String(parsed?.role || '').toLowerCase();
  const isEntryOrIntern = /(intern|analyst|sde-1|sde 1|associate|graduate)/i.test(roleLower);
  let roleSum = 0;
  let roleCount = 0;
  for (const o of existingOffers) {
    if (
      o.verificationStatus === 'Verified' &&
      String(o.role || '').toLowerCase() === roleLower &&
      Number(o.totalCtc) > 0
    ) {
      roleSum += Number(o.totalCtc);
      roleCount += 1;
    }
  }
  const roleAvg = roleCount > 0 ? roleSum / roleCount : 0;

  if ((isEntryOrIntern && total > 6500000) || (roleAvg > 0 && total > roleAvg * 2.2)) {
    score += 22;
    flags.push({
      code: 'ANOMALOUS_CTC_SPIKE',
      severity: 'high',
      message: `Reported CTC (₹${total.toLocaleString('en-IN')}) significantly exceeds verified campus benchmarks for ${parsed?.role || 'this role'}.`
    });
  }

  if (/(registration fee|security deposit|refundable deposit|pay.*within|upi|whatsapp only)/i.test(rawText || '')) {
    score += 30;
    flags.push({
      code: 'ADVANCE_FEE_SIGNAL',
      severity: 'critical',
      message: 'Document asks for a deposit, fee, or off-platform payment — a known recruitment scam signal.'
    });
  }

  if (duplicateCheck?.isDuplicate) {
    score += 24;
    flags.push({
      code: 'DUPLICATE_OFFER_DETECTED',
      severity: 'high',
      message: duplicateCheck.matchReasons[0] || 'Duplicate offer record detected in VeriOffer registry.'
    });
  }

  const riskScore = Math.max(0, Math.min(100, score));
  let riskLevel = 'Low';
  if (riskScore >= 70) riskLevel = 'Critical';
  else if (riskScore >= 45) riskLevel = 'High';
  else if (riskScore >= 20) riskLevel = 'Medium';

  return { riskScore, riskLevel, flags };
}

/**
 * Analyze offer text using deterministic OCR/fraud rules plus optional session-only
 * Live AI enrichment with safe fallback when offline or unconfigured.
 *
 * @param {object} params
 * @returns {Promise<object>} Complete analysis result.
 */
export async function analyzeOfferWithOptionalAI({
  rawText,
  fileName = 'uploaded-offer.txt',
  existingOffers = [],
  candidateEmail = '',
  aiConfig = null
}) {
  const sanitizedText = sanitizeMultilineText(rawText);
  const parsed = extractOfferDetails(sanitizedText);
  if (!parsed.candidateEmail && candidateEmail) {
    parsed.candidateEmail = sanitizeEmail(candidateEmail);
  }
  if (!parsed.offerId) {
    parsed.offerId = generateUniqueOfferId(existingOffers.map((o) => o.offerId));
  }

  const documentHash = await generateOfferHash({ ...parsed, documentText: sanitizedText });
  const duplicateCheck = detectDuplicateOffer({ ...parsed, documentHash }, existingOffers);
  const deterministicRisk = evaluateOfferRiskDeterministic(
    parsed,
    sanitizedText,
    existingOffers,
    duplicateCheck
  );

  const hasSessionKey = typeof aiConfig?.apiKey === 'string' && aiConfig.apiKey.trim().length > 0;
  const liveAI = hasSessionKey ? await callLiveAIProvider({ parsed, aiConfig }) : null;

  const analysisMode = liveAI
    ? liveAI.mode
    : hasSessionKey
      ? 'Deterministic Engine (Live AI Unavailable — Safe Fallback)'
      : 'Deterministic OCR & Fraud Engine';

  const aiSummary = liveAI
    ? liveAI.summary
    : deterministicRisk.flags.length === 0
      ? 'No structural anomalies detected. Corporate domain, CTC arithmetic, and signatory markers align.'
      : `${deterministicRisk.flags.length} risk indicator(s) detected by deterministic audit rules.`;

  return {
    fileName: sanitizeText(fileName, 140),
    rawText: sanitizedText,
    parsed,
    documentHash,
    duplicateCheck,
    riskScore: deterministicRisk.riskScore,
    riskLevel: deterministicRisk.riskLevel,
    flags: deterministicRisk.flags,
    analysisMode,
    aiSummary
  };
}
