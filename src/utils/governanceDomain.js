import { sanitizeText } from './sanitize';

/**
 * Create a new fraud report starting strictly in "Under Investigation" status.
 *
 * @param {object} payload - Report inputs.
 * @param {object} currentUser - Reporter session.
 * @returns {object|null} Fraud report record or null if validation fails.
 */
export function buildFraudReportRecord(payload, currentUser) {
  const cleanTarget = sanitizeText(payload?.targetName, 140);
  const cleanEvidence = sanitizeText(payload?.evidence, 1000);
  const cleanOfferId = sanitizeText(payload?.offerId, 40).toUpperCase() || 'UNSPECIFIED';

  if (!cleanTarget || cleanEvidence.length < 10) {
    return null;
  }

  return {
    id: `FR-2026-${Math.floor(100 + Math.random() * 900)}`,
    targetType: ['Candidate', 'HR', 'Company'].includes(payload?.targetType)
      ? payload.targetType
      : 'HR',
    targetName: cleanTarget,
    offerId: cleanOfferId,
    fraudType: sanitizeText(payload?.fraudType, 80) || 'Fake Letter',
    evidence: cleanEvidence,
    reportedBy: `${currentUser.name} (${currentUser.roleLabel})`,
    status: 'Under Investigation',
    aiRiskScore: 76,
    aiFlags: ['Submitted with evidence for Placement Admin investigation'],
    decisionReason: '',
    createdAt: new Date().toISOString()
  };
}

/**
 * Create a blacklist entry when an Admin confirms fraud on an investigated report.
 *
 * @param {object} report - Investigated fraud report.
 * @param {string} cleanReason - Sanitized mandatory decision reason.
 * @returns {object} New blacklist record.
 */
export function buildBlacklistFromReport(report, cleanReason) {
  return {
    id: `BL-2026-${Math.floor(100 + Math.random() * 900)}`,
    reportId: report.id,
    entityType: report.targetType,
    entityName: report.targetName,
    offerId: report.offerId,
    fraudType: report.fraudType,
    status: 'Blacklisted',
    reason: cleanReason,
    blacklistedAt: new Date().toISOString(),
    appealStatus: 'None',
    appealExplanation: '',
    appealSubmittedAt: '',
    appealDecisionReason: ''
  };
}
