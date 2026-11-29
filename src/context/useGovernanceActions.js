import { useCallback, useEffect, useRef, useState } from 'react';
import { INITIAL_BLACKLIST, INITIAL_FRAUD_REPORTS } from '../data/seedData';
import { buildBlacklistFromReport, buildFraudReportRecord } from '../utils/governanceDomain';
import { sanitizeText } from '../utils/sanitize';

/**
 * Custom hook managing fraud reporting, Admin investigations, blacklisting,
 * and formal appeals/reinstatement workflows.
 *
 * @param {object} params
 * @param {object|null} params.saved - Restored localStorage state snapshot.
 * @param {object} params.currentUser - Authenticated user session.
 * @param {Function} params.pushAuditEntry - Audit chain logger.
 * @param {Function} params.pushNotification - Notification dispatcher.
 * @param {Function} params.showToast - Toast feedback callback.
 * @returns {object} Governance state and actions.
 */
export function useGovernanceActions({
  saved,
  currentUser,
  pushAuditEntry,
  pushNotification,
  showToast
}) {
  const [fraudReports, setFraudReports] = useState(saved?.fraudReports || INITIAL_FRAUD_REPORTS);
  const [blacklist, setBlacklist] = useState(saved?.blacklist || INITIAL_BLACKLIST);

  const fraudReportsRef = useRef(fraudReports);
  const blacklistRef = useRef(blacklist);

  useEffect(() => {
    fraudReportsRef.current = fraudReports;
  }, [fraudReports]);

  useEffect(() => {
    blacklistRef.current = blacklist;
  }, [blacklist]);

  const submitFraudReport = useCallback(
    async (payload) => {
      const report = buildFraudReportRecord(payload, currentUser);
      if (!report) {
        showToast('Provide target identifier and detailed evidence (min 10 chars).', 'error');
        return { ok: false, error: 'Invalid report fields' };
      }

      setFraudReports((prev) => [report, ...prev]);
      await pushAuditEntry({
        actorRole: currentUser.role,
        actorName: currentUser.name,
        action: 'FRAUD_REPORTED',
        targetId: report.id,
        details: `Reported ${report.targetType} (${report.targetName}) for ${report.fraudType} on ${report.offerId}.`
      });
      pushNotification({
        recipientRole: 'admin',
        title: `New Fraud Investigation: ${report.id}`,
        message: `${report.targetType} ${report.targetName} flagged for ${report.fraudType}.`,
        type: 'alert'
      });
      showToast(`Report ${report.id} submitted and placed Under Investigation.`, 'warning');
      return { ok: true, report };
    },
    [currentUser, pushAuditEntry, pushNotification, showToast]
  );

  const adjudicateFraudReport = useCallback(
    async (reportId, decision, reason) => {
      if (currentUser.role !== 'admin') {
        showToast('Access denied: Only Placement Admin can adjudicate fraud reports.', 'error');
        return { ok: false, error: 'Forbidden: Admin role required.' };
      }

      const cleanReason = sanitizeText(reason, 500);
      if (cleanReason.length < 5) {
        showToast('A mandatory Decision Reason (min 5 characters) is required.', 'error');
        return { ok: false, error: 'Decision reason required.' };
      }

      const report = fraudReportsRef.current.find((r) => r.id === reportId);
      if (!report) return { ok: false, error: 'Report not found.' };

      const isBlacklist = decision === 'Blacklist';
      setFraudReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? { ...r, status: isBlacklist ? 'Blacklisted' : 'Dismissed', decisionReason: cleanReason }
            : r
        )
      );

      const createdBlacklist = isBlacklist ? buildBlacklistFromReport(report, cleanReason) : null;
      if (createdBlacklist) {
        setBlacklist((prev) => [createdBlacklist, ...prev]);
      }

      await pushAuditEntry({
        actorRole: 'admin',
        actorName: currentUser.name,
        action: isBlacklist ? 'BLACKLIST_CONFIRMED' : 'FRAUD_REPORT_DISMISSED',
        targetId: createdBlacklist ? createdBlacklist.id : reportId,
        details: `${isBlacklist ? 'Confirmed fraud & blacklisted' : 'Dismissed fraud report for'} ${report.targetName}. Reason: ${cleanReason}`
      });
      showToast(
        isBlacklist
          ? `Entity ${report.targetName} blacklisted (${createdBlacklist.id}).`
          : `Fraud report ${reportId} dismissed with audit log.`,
        isBlacklist ? 'warning' : 'success'
      );
      return { ok: true, blacklistEntry: createdBlacklist };
    },
    [currentUser, pushAuditEntry, showToast]
  );

  const submitAppeal = useCallback(
    async (blacklistId, explanation) => {
      const cleanExplanation = sanitizeText(explanation, 1000);
      if (cleanExplanation.length < 10) {
        showToast('Please provide a detailed appeal explanation (min 10 chars).', 'error');
        return { ok: false, error: 'Explanation too short.' };
      }

      const entry = blacklistRef.current.find((b) => b.id === blacklistId);
      if (!entry) return { ok: false, error: 'Blacklist record not found.' };

      setBlacklist((prev) =>
        prev.map((b) =>
          b.id === blacklistId
            ? {
                ...b,
                appealStatus: 'Appeal Submitted',
                appealExplanation: cleanExplanation,
                appealSubmittedAt: new Date().toISOString()
              }
            : b
        )
      );

      await pushAuditEntry({
        actorRole: currentUser.role,
        actorName: currentUser.name,
        action: 'APPEAL_SUBMITTED',
        targetId: blacklistId,
        details: `Submitted formal appeal for ${entry.entityName}: ${cleanExplanation.slice(0, 120)}`
      });
      pushNotification({
        recipientRole: 'admin',
        title: `Appeal Submitted on ${blacklistId}`,
        message: `${entry.entityName} submitted a formal appeal requesting reinstatement.`,
        type: 'info'
      });
      showToast(`Appeal submitted for ${blacklistId}.`, 'info');
      return { ok: true };
    },
    [currentUser, pushAuditEntry, pushNotification, showToast]
  );

  const adjudicateAppeal = useCallback(
    async (blacklistId, outcome, decisionReason) => {
      if (currentUser.role !== 'admin') {
        showToast('Access denied: Only Placement Admin can rule on appeals.', 'error');
        return { ok: false, error: 'Forbidden' };
      }

      const cleanReason = sanitizeText(decisionReason, 500);
      if (cleanReason.length < 5) {
        showToast('Decision reason is mandatory for appeal rulings.', 'error');
        return { ok: false, error: 'Decision reason required.' };
      }

      const approved = outcome === 'Approve';
      const appealStatus = approved ? 'Appeal Approved (Reinstated)' : 'Appeal Rejected';
      setBlacklist((prev) =>
        prev.map((b) =>
          b.id === blacklistId
            ? {
                ...b,
                status: approved ? 'Reinstated' : 'Blacklisted',
                appealStatus,
                appealDecisionReason: cleanReason
              }
            : b
        )
      );

      await pushAuditEntry({
        actorRole: 'admin',
        actorName: currentUser.name,
        action: approved ? 'APPEAL_APPROVED_REINSTATED' : 'APPEAL_REJECTED',
        targetId: blacklistId,
        details: `${appealStatus} for ${blacklistId}. Reason: ${cleanReason}`
      });
      showToast(
        `${appealStatus} recorded permanently for ${blacklistId}.`,
        approved ? 'success' : 'warning'
      );
      return { ok: true };
    },
    [currentUser, pushAuditEntry, showToast]
  );

  const resetGovernance = useCallback(() => {
    setFraudReports(INITIAL_FRAUD_REPORTS);
    setBlacklist(INITIAL_BLACKLIST);
  }, []);

  return {
    fraudReports,
    blacklist,
    submitFraudReport,
    adjudicateFraudReport,
    submitAppeal,
    adjudicateAppeal,
    resetGovernance
  };
}
