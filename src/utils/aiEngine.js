import { generateOfferHash, generateUniqueOfferId } from './crypto';
import { sanitizeAmount, sanitizeEmail, sanitizeMultilineText, sanitizeText } from './sanitize';

/**
 * Official corporate domains for participating verified employers.
 */
export const OFFICIAL_COMPANY_DOMAINS = {
  atlassian: 'atlassian.com',
  phonepe: 'phonepe.com',
  flipkart: 'flipkart.com',
  zepto: 'zeptonow.com',
  zomato: 'zomato.com',
  cred: 'cred.club',
  razorpay: 'razorpay.com',
  swiggy: 'swiggy.in'
};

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

/**
 * Three 1-click demo presets for instant judge evaluation of the AI Scanner.
 */
export const SCANNER_DEMO_PRESETS = {
  genuine: {
    label: 'Sample Genuine Offer',
    fileName: 'Atlassian_SDE1_Offer_AnanyaVerma.txt',
    text: [
      'ATLASSIAN INDIA PRIVATE LIMITED — OFFICIAL OFFER OF EMPLOYMENT',
      'Offer ID: VO-2026-8841',
      'Candidate Name: Ananya Verma',
      'Candidate Email: ananya.verma@iitb.ac.in',
      'Company: Atlassian',
      'Role: SDE-1 (Backend Platform)',
      'Total CTC: INR 34,00,000',
      'Fixed Pay: INR 26,00,000',
      'Variable Pay: INR 8,00,000',
      'Joining Date: 2026-07-06',
      'HR Contact Email: talent@atlassian.com',
      'Location: Bengaluru, India',
      'Digitally Signed by Authorized Signatory, Talent Acquisition India — Atlassian'
    ].join('\n')
  },
  fake: {
    label: 'Sample Fake / Tampered Offer',
    fileName: 'PhonePe_URGENT_Offer_Letter.txt',
    text: [
      'PHONEPE PRIVATE LIMITED — URGENT EMPLOYMENT LETTER',
      'Offer ID: VO-2026-9910',
      'Candidate Name: Ananya Verma',
      'Candidate Email: ananya.verma@iitb.ac.in',
      'Company: PhonePe',
      'Role: SDE-1',
      'Total CTC: INR 92,00,000',
      'Fixed Pay: INR 36,00,000',
      'Variable Pay: INR 14,00,000',
      'Joining Date: 2026-06-15',
      'HR Contact Email: phonepe.hr.recruitment@gmail.com',
      'Please pay a refundable onboarding verification deposit of INR 4,500 within 24 hours to confirm seat.'
    ].join('\n')
  },
  duplicate: {
    label: 'Sample Duplicate Offer',
    fileName: 'Flipkart_SDE1_Duplicate_Submission.txt',
    text: [
      'FLIPKART INTERNET PRIVATE LIMITED — OFFER LETTER',
      'Offer ID: VO-2026-4102',
      'Candidate Name: Ananya Verma',
      'Candidate Email: ananya.verma@iitb.ac.in',
      'Company: Flipkart',
      'Role: SDE-1',
      'Total CTC: INR 28,50,000',
      'Fixed Pay: INR 24,00,000',
      'Variable Pay: INR 4,50,000',
      'Joining Date: 2026-07-13',
      'HR Contact Email: campus-hiring@flipkart.com',
      'Authorized Digital Signature: Flipkart University Recruiting'
    ].join('\n')
  }
};

/**
 * Parse monetary amount strings including INR/Rs comma numbers and LPA notation.
 *
 * @param {string} rawValue - Matched salary substring.
 * @returns {number} Monetary value in INR.
 */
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

/**
 * Extract structured offer fields from raw OCR or pasted offer letter text.
 *
 * @param {string} rawText - Offer letter content.
 * @returns {object} Extracted fields and extraction metadata.
 */
export function extractOfferDetails(rawText) {
  const cleanText = sanitizeMultilineText(rawText);

  const matchField = (patterns) => {
    for (const pattern of patterns) {
      const m = cleanText.match(pattern);
      if (m && m[1]) {
        return sanitizeText(m[1], 180);
      }
    }
    return '';
  };

  const offerIdRaw = matchField([
    /Offer\s*ID\s*[:-]\s*([A-Z0-9-]{6,24})/i,
    /\b(VO-\d{4}-[A-Z0-9]{4})\b/i
  ]).toUpperCase();

  let company = matchField([
    /Company(?:\s*Name)?\s*[:-]\s*([^\n]+)/i,
    /Employer\s*[:-]\s*([^\n]+)/i
  ]);
  if (!company) {
    const known = Object.keys(OFFICIAL_COMPANY_DOMAINS).find((name) =>
      new RegExp(`\\b${name}\\b`, 'i').test(cleanText)
    );
    if (known) {
      company = known.charAt(0).toUpperCase() + known.slice(1);
    }
  }

  const role = matchField([
    /(?:Job\s*)?Role\s*[:-]\s*([^\n]+)/i,
    /Position\s*[:-]\s*([^\n]+)/i,
    /Designation\s*[:-]\s*([^\n]+)/i
  ]);

  const totalCtcRaw = matchField([
    /Total\s*CTC\s*[:-]\s*([^\n]+)/i,
    /Annual\s*CTC\s*[:-]\s*([^\n]+)/i,
    /CTC\s*[:-]\s*([^\n]+)/i
  ]);

  const fixedRaw = matchField([
    /Fixed\s*(?:Pay|Salary|Component)?\s*[:-]\s*([^\n]+)/i,
    /Base\s*(?:Pay|Salary)\s*[:-]\s*([^\n]+)/i
  ]);

  const variableRaw = matchField([
    /Variable\s*(?:Pay|Bonus|Component)?\s*[:-]\s*([^\n]+)/i,
    /Performance\s*Bonus\s*[:-]\s*([^\n]+)/i
  ]);

  const joiningDate = matchField([
    /Joining\s*Date\s*[:-]\s*([^\n]+)/i,
    /Start\s*Date\s*[:-]\s*([^\n]+)/i
  ]);

  const hrEmailRaw = matchField([
    /HR\s*(?:Contact\s*)?Email\s*[:-]\s*([^\s,\n]+@[^\s,\n]+)/i,
    /Recruiter\s*Email\s*[:-]\s*([^\s,\n]+@[^\s,\n]+)/i
  ]);

  const candidateEmailRaw = matchField([
    /Candidate\s*Email\s*[:-]\s*([^\s,\n]+@[^\s,\n]+)/i
  ]);

  const candidateName = matchField([
    /Candidate\s*Name\s*[:-]\s*([^\n]+)/i
  ]);

  const allEmails = cleanText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const candidateEmail = sanitizeEmail(candidateEmailRaw || '');
  const fallbackHrEmail = allEmails.find((e) => sanitizeEmail(e) !== candidateEmail) || '';
  const hrEmail = sanitizeEmail(hrEmailRaw || fallbackHrEmail);

  const hasSignature =
    /(digitally\s*signed|authorized\s*signatory|digital\s*signature|verified\s*signatory|campus\s*recruiting)/i.test(
      cleanText
    );

  return {
    offerId: offerIdRaw,
    company: company || 'Unknown Organization',
    role: role || 'Software Engineer',
    totalCtc: parseMoneyToken(totalCtcRaw),
    fixedPay: parseMoneyToken(fixedRaw),
    variablePay: parseMoneyToken(variableRaw),
    joiningDate: joiningDate || '2026-07-01',
    hrEmail,
    candidateEmail,
    candidateName,
    hasSignature
  };
}

/**
 * Detect duplicate offers by Offer ID, SHA-256 document hash, or matching Candidate + Company + Role.
 *
 * @param {object} candidateOffer - Candidate offer fields + documentHash.
 * @param {Array<object>} existingOffers - Existing offers in platform state.
 * @returns {{isDuplicate: boolean, matchReasons: string[], matchedOfferIds: string[]}}
 */
export function detectDuplicateOffer(candidateOffer, existingOffers = []) {
  const matchReasons = [];
  const matchedOfferIds = new Set();

  const targetId = String(candidateOffer?.offerId || '').trim().toUpperCase();
  const targetHash = String(candidateOffer?.documentHash || '').trim();
  const targetCandidate = sanitizeEmail(candidateOffer?.candidateEmail);
  const targetCompany = sanitizeText(candidateOffer?.company, 120).toLowerCase();
  const targetRole = sanitizeText(candidateOffer?.role, 120).toLowerCase();

  for (const existing of existingOffers) {
    if (!existing) continue;
    const existingId = String(existing.offerId || '').trim().toUpperCase();
    const existingHash = String(existing.documentHash || '').trim();
    const existingCandidate = sanitizeEmail(existing.candidateEmail);
    const existingCompany = sanitizeText(existing.company, 120).toLowerCase();
    const existingRole = sanitizeText(existing.role, 120).toLowerCase();

    if (targetId && existingId && targetId === existingId) {
      matchedOfferIds.add(existing.offerId);
      matchReasons.push(`Duplicate Unique Offer ID (${existing.offerId}) already exists in registry.`);
    }

    if (targetHash && existingHash && targetHash === existingHash) {
      matchedOfferIds.add(existing.offerId);
      matchReasons.push(`Exact SHA-256 document hash collision with ${existing.offerId}.`);
    }

    if (
      targetCandidate &&
      targetCompany &&
      targetRole &&
      existingCandidate === targetCandidate &&
      existingCompany === targetCompany &&
      existingRole === targetRole
    ) {
      matchedOfferIds.add(existing.offerId);
      matchReasons.push(
        `Duplicate Candidate + Company + Role record (${existing.company} / ${existing.role}) matches ${existing.offerId}.`
      );
    }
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
 * @param {Array<object>} [existingOffers=[]] - Existing offers for duplicate/CTC comparison.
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

  // 1. Free/spoofed HR domain check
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

  // 2. CTC arithmetic integrity check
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

  // 3. Official signature presence
  if (!parsed?.hasSignature) {
    score += 16;
    flags.push({
      code: 'MISSING_SIGNATURE',
      severity: 'medium',
      message: 'No authorized digital signature or signatory verification block detected.'
    });
  }

  // 4. Anomalous CTC spike check
  const roleLower = String(parsed?.role || '').toLowerCase();
  const isEntryOrIntern = /(intern|analyst|sde-1|sde 1|associate|graduate)/i.test(roleLower);
  const verifiedRoleOffers = existingOffers.filter(
    (o) =>
      o.verificationStatus === 'Verified' &&
      String(o.role || '').toLowerCase() === roleLower &&
      Number(o.totalCtc) > 0
  );
  const roleAvg =
    verifiedRoleOffers.length > 0
      ? verifiedRoleOffers.reduce((acc, o) => acc + Number(o.totalCtc), 0) / verifiedRoleOffers.length
      : 0;

  if ((isEntryOrIntern && total > 6500000) || (roleAvg > 0 && total > roleAvg * 2.2)) {
    score += 22;
    flags.push({
      code: 'ANOMALOUS_CTC_SPIKE',
      severity: 'high',
      message: `Reported CTC (₹${total.toLocaleString('en-IN')}) significantly exceeds verified campus benchmarks for ${parsed?.role || 'this role'}.`
    });
  }

  // 5. Advance fee / urgent coercion phrases
  if (/(registration fee|security deposit|refundable deposit|pay.*within|upi|whatsapp only)/i.test(rawText || '')) {
    score += 30;
    flags.push({
      code: 'ADVANCE_FEE_SIGNAL',
      severity: 'critical',
      message: 'Document asks for a deposit, fee, or off-platform payment — a known recruitment scam signal.'
    });
  }

  // 6. Duplicate alert signal
  if (duplicateCheck?.isDuplicate) {
    score += 24;
    flags.push({
      code: 'DUPLICATE_OFFER_DETECTED',
      severity: 'high',
      message: duplicateCheck.matchReasons[0] || 'Duplicate offer record detected in VeriOffer registry.'
    });
  }

  const clampedScore = Math.max(0, Math.min(100, score));
  let riskLevel = 'Low';
  if (clampedScore >= 70) riskLevel = 'Critical';
  else if (clampedScore >= 45) riskLevel = 'High';
  else if (clampedScore >= 20) riskLevel = 'Medium';

  return {
    riskScore: clampedScore,
    riskLevel,
    flags
  };
}

/**
 * Optional live AI analysis (OpenAI-compatible / Gemini / Adaption) using a
 * session-only user-supplied API key, with deterministic fallback so the app
 * remains 100% functional without network or API credentials.
 *
 * @param {object} params
 * @param {string} params.rawText - Offer letter text.
 * @param {string} [params.fileName] - Uploaded file name.
 * @param {Array<object>} [params.existingOffers] - Existing offers for duplicate check.
 * @param {string} [params.candidateEmail] - Signed-in candidate email fallback.
 * @param {object|null} [params.aiConfig] - Session-only AI key/provider config.
 * @returns {Promise<object>} Full analysis result including SHA-256 hash, fields, risk, and duplicate diagnostics.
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

  const documentHash = await generateOfferHash({
    ...parsed,
    documentText: sanitizedText
  });

  const duplicateCheck = detectDuplicateOffer(
    {
      ...parsed,
      documentHash
    },
    existingOffers
  );

  const deterministicRisk = evaluateOfferRiskDeterministic(
    parsed,
    sanitizedText,
    existingOffers,
    duplicateCheck
  );

  let analysisMode = 'Deterministic OCR & Fraud Engine';
  let aiSummary =
    deterministicRisk.flags.length === 0
      ? 'No structural anomalies detected. Corporate domain, CTC arithmetic, and signatory markers align.'
      : `${deterministicRisk.flags.length} risk indicator(s) detected by deterministic audit rules.`;

  const apiKey = typeof aiConfig?.apiKey === 'string' ? aiConfig.apiKey.trim() : '';
  if (apiKey) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const redactedPrompt = `Analyze this recruitment offer metadata for anomalies (no PII): Company=${parsed.company}, Role=${parsed.role}, TotalCTC=${parsed.totalCtc}, Fixed=${parsed.fixedPay}, Variable=${parsed.variablePay}, HRDomain=${parsed.hrEmail.split('@')[1] || 'none'}, HasSignature=${parsed.hasSignature}. Return JSON {"summary": string}.`;

      let response;
      if (aiConfig.provider === 'gemini') {
        const model = aiConfig.model || 'gemini-2.0-flash';
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: redactedPrompt }] }]
            })
          }
        );
      } else {
        const endpoint =
          aiConfig.provider === 'adaption' && aiConfig.endpoint
            ? aiConfig.endpoint
            : aiConfig.endpoint || 'https://api.openai.com/v1/chat/completions';
        response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: aiConfig.model || 'gpt-4o-mini',
            messages: [{ role: 'user', content: redactedPrompt }],
            temperature: 0.1
          })
        });
      }

      clearTimeout(timeoutId);
      if (response.ok) {
        const json = await response.json();
        const candidateText =
          json?.choices?.[0]?.message?.content ||
          json?.candidates?.[0]?.content?.parts?.[0]?.text ||
          json?.summary ||
          '';
        if (candidateText) {
          analysisMode = `Live AI (${aiConfig.provider || 'openai'}) + Deterministic Guardrails`;
          aiSummary = sanitizeText(candidateText, 360);
        }
      } else {
        analysisMode = 'Deterministic Engine (Live AI Unavailable — Safe Fallback)';
      }
    } catch {
      analysisMode = 'Deterministic Engine (Live AI Unavailable — Safe Fallback)';
    }
  }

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
