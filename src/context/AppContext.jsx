import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  GENESIS_HASH,
  INITIAL_BLACKLIST,
  INITIAL_FRAUD_REPORTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OFFERS,
  ROLE_PROFILES
} from '../data/seedData';
import { OFFICIAL_COMPANY_DOMAINS } from '../data/scannerPresets';
import { createChainedAuditEntry, verifyAuditChain } from '../utils/crypto';
import { buildBlacklistFromReport, buildFraudReportRecord } from '../utils/governanceDomain';
import {
  ALLOWED_LIFECYCLE_STATUSES,
  buildOfficialOfferRecord,
  buildScannedOfferRecord,
  evaluateCompetingOffersQuery,
  formatPublicOfferLookup
} from '../utils/offerDomain';
import { sanitizeEmail, sanitizeText } from '../utils/sanitize';
import {
  buildInitialAuditTrail,
  loadSavedState,
  savePlatformState,
  STORAGE_KEY
} from '../utils/storage';

const AppContext = createContext(null);

/**
 * Root state provider for VeriOffer managing RBAC, cryptographic offer verification,
 * consent-gated HR checks, chained SHA-256 audit logs, and fraud/appeals governance.
 */
export function AppProvider({ children }) {
  const saved = useMemo(() => loadSavedState(), []);

  const [currentUser, setCurrentUser] = useState(saved?.currentUser || ROLE_PROFILES.candidate);
  const [offers, setOffers] = useState(saved?.offers || INITIAL_OFFERS);
  const [fraudReports, setFraudReports] = useState(saved?.fraudReports || INITIAL_FRAUD_REPORTS);
  const [blacklist, setBlacklist] = useState(saved?.blacklist || INITIAL_BLACKLIST);
  const [notifications, setNotifications] = useState(
    saved?.notifications || INITIAL_NOTIFICATIONS
  );
  const [auditTrail, setAuditTrail] = useState(saved?.auditTrail || []);
  const [chainVerification, setChainVerification] = useState(null);
  const [toast, setToast] = useState(null);

  // Session-only AI configuration (never persisted to localStorage or source)
  const [aiConfig, setAiConfig] = useState({
    provider: 'openai',
    apiKey: '',
    endpoint: '',
    model: ''
  });

  // Refs keep sequential async actions free of stale React closures
  const auditTrailRef = useRef(auditTrail);
  const offersRef = useRef(offers);
  const fraudReportsRef = useRef(fraudReports);
  const blacklistRef = useRef(blacklist);

  useEffect(() => {
    auditTrailRef.current = auditTrail;
  }, [auditTrail]);
  useEffect(() => {
    offersRef.current = offers;
  }, [offers]);
  useEffect(() => {
    fraudReportsRef.current = fraudReports;
  }, [fraudReports]);
  useEffect(() => {
    blacklistRef.current = blacklist;
  }, [blacklist]);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ id: Date.now(), message: sanitizeText(message, 220), tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;
    if (auditTrail.length === 0) {
      buildInitialAuditTrail().then((chain) => {
        if (active) {
          auditTrailRef.current = chain;
          setAuditTrail(chain);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [auditTrail.length]);

  useEffect(() => {
    const timer = setTimeout(() => {
      savePlatformState({
        currentUser,
        offers,
        fraudReports,
        blacklist,
        notifications,
        auditTrail
      });
    }, 120);
    return () => clearTimeout(timer);
  }, [currentUser, offers, fraudReports, blacklist, notifications, auditTrail]);

  const pushAuditEntry = useCallback(async ({ actorRole, actorName, action, targetId, details }) => {
    let currentTrail = auditTrailRef.current;
    if (currentTrail.length === 0) {
      currentTrail = await buildInitialAuditTrail();
    }
    const previousHash =
      currentTrail.length > 0 ? currentTrail[currentTrail.length - 1].currentHash : GENESIS_HASH;
    const entry = await createChainedAuditEntry({
      previousHash,
      actorRole,
      actorName,
      action,
      targetId,
      details
    });
    const nextTrail = [...currentTrail, entry];
    auditTrailRef.current = nextTrail;
    setAuditTrail(nextTrail);
    setChainVerification(null);
    return entry;
  }, []);

  const pushNotification = useCallback(({ recipientRole, title, message, type = 'info' }) => {
    setNotifications((prev) => [
      {
        id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        recipientRole,
        title: sanitizeText(title, 120),
        message: sanitizeText(message, 280),
        type,
        read: false,
        timestamp: new Date().toISOString()
      },
      ...prev
    ]);
  }, []);

  /** Switch active demo persona immediately via the 1-Click Role Switcher. */
  const switchRole = useCallback(
    (roleKey) => {
      const profile = ROLE_PROFILES[roleKey];
      if (!profile) return;
      setCurrentUser(profile);
      showToast(`Switched active workspace to ${profile.roleLabel}: ${profile.name}`, 'info');
    },
    [showToast]
  );

  /** Sign in or register a user session inside the client-side RBAC portal. */
  const signInUser = useCallback(
    ({ role = 'candidate', name, email, company }) => {
      const cleanRole = ['candidate', 'hr', 'admin'].includes(role) ? role : 'candidate';
      const base = ROLE_PROFILES[cleanRole];
      const cleanEmail = sanitizeEmail(email) || base.email;
      const cleanCompany = sanitizeText(company, 80) || base.company || 'Flipkart';
      const nextUser = {
        ...base,
        id: `${cleanRole.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
        name: sanitizeText(name, 80) || base.name,
        email: cleanEmail,
        ...(cleanRole === 'hr'
          ? {
              company: cleanCompany,
              domain: cleanEmail.includes('@') ? cleanEmail.split('@')[1] : base.domain,
              organizationVerified: true
            }
          : {})
      };
      setCurrentUser(nextUser);
      showToast(`Signed in as ${nextUser.name} (${nextUser.roleLabel})`, 'success');
      return nextUser;
    },
    [showToast]
  );

  /** Reset all pre-seeded offers, fraud investigations, blacklist records, and audit chain. */
  const resetDemoData = useCallback(async () => {
    localStorage.removeItem(STORAGE_KEY);
    const freshChain = await buildInitialAuditTrail();
    setCurrentUser(ROLE_PROFILES.candidate);
    setOffers(INITIAL_OFFERS);
    setFraudReports(INITIAL_FRAUD_REPORTS);
    setBlacklist(INITIAL_BLACKLIST);
    setNotifications(INITIAL_NOTIFICATIONS);
    auditTrailRef.current = freshChain;
    setAuditTrail(freshChain);
    setChainVerification(null);
    showToast('Demo state reset to baseline verified dataset.', 'info');
  }, [showToast]);

  /** Submit an analyzed offer letter from the Candidate AI Offer Scanner. */
  const submitScannedOffer = useCallback(
    async (scanResult) => {
      if (!scanResult?.parsed) return { ok: false, error: 'Invalid scan payload.' };
      const { offer: newOffer, duplicateCheck } = buildScannedOfferRecord(
        scanResult,
        currentUser,
        offersRef.current
      );

      setOffers((prev) => [newOffer, ...prev]);
      await pushAuditEntry({
        actorRole: currentUser.role,
        actorName: currentUser.name,
        action: duplicateCheck.isDuplicate ? 'OFFER_SUBMITTED_DUPLICATE_FLAG' : 'OFFER_SUBMITTED',
        targetId: newOffer.offerId,
        details: `Candidate submitted ${newOffer.company} (${newOffer.role}) offer; AI risk score ${newOffer.riskScore}/100.`
      });
      pushNotification({
        recipientRole: 'hr',
        title: duplicateCheck.isDuplicate
          ? `Duplicate Alert: ${newOffer.offerId}`
          : `New Offer Verification Request: ${newOffer.offerId}`,
        message: `${newOffer.candidateName} submitted an offer claiming ${newOffer.company} (${newOffer.role}).`,
        type: duplicateCheck.isDuplicate ? 'warning' : 'info'
      });
      showToast(
        duplicateCheck.isDuplicate
          ? `Offer ${newOffer.offerId} submitted with Duplicate Alert flag.`
          : `Offer ${newOffer.offerId} hashed (SHA-256) and queued for verification.`,
        duplicateCheck.isDuplicate ? 'warning' : 'success'
      );
      return { ok: true, offer: newOffer };
    },
    [currentUser, pushAuditEntry, pushNotification, showToast]
  );

  /** Issue a SHA-256 signed official offer letter (HR role enforced). */
  const issueOfficialOffer = useCallback(
    async (form) => {
      if (currentUser.role !== 'hr') {
        showToast('Access denied: Only verified HR accounts can issue official offers.', 'error');
        return { ok: false, error: 'Forbidden: HR role required.' };
      }
      const newOffer = await buildOfficialOfferRecord(form, currentUser, offersRef.current);
      if (!newOffer) {
        showToast('Please provide candidate email, company, role, and valid CTC.', 'error');
        return { ok: false, error: 'Missing required fields.' };
      }

      setOffers((prev) => [newOffer, ...prev]);
      await pushAuditEntry({
        actorRole: 'hr',
        actorName: `${currentUser.name} (${newOffer.company})`,
        action: 'OFFER_ISSUED',
        targetId: newOffer.offerId,
        details: `Issued SHA-256 signed official offer for ${newOffer.candidateEmail} (${newOffer.role}).`
      });
      pushNotification({
        recipientRole: 'candidate',
        title: `New Official Offer from ${newOffer.company}`,
        message: `${newOffer.company} issued SHA-256 verified offer ${newOffer.offerId} for ${newOffer.role}.`,
        type: 'verified'
      });
      showToast(`Official offer ${newOffer.offerId} signed with SHA-256 and sent.`, 'success');
      return { ok: true, offer: newOffer };
    },
    [currentUser, pushAuditEntry, pushNotification, showToast]
  );

  /** Verify or reject a pending candidate-submitted offer (HR or Admin enforced). */
  const verifyPendingOffer = useCallback(
    async (offerId, decision, reason = '') => {
      if (currentUser.role !== 'hr' && currentUser.role !== 'admin') {
        showToast('Access denied: HR or Admin role required to verify offers.', 'error');
        return { ok: false, error: 'Forbidden' };
      }
      const cleanReason = sanitizeText(reason, 400);
      if (decision === 'Rejected' && cleanReason.length < 5) {
        showToast('A rejection reason (min 5 characters) is mandatory.', 'error');
        return { ok: false, error: 'Reason required' };
      }
      const target = offersRef.current.find((o) => o.offerId === offerId);
      if (!target) return { ok: false, error: 'Offer not found' };

      const nextStatus = decision === 'Verified' ? 'Verified' : 'Rejected';
      setOffers((prev) =>
        prev.map((o) =>
          o.offerId === offerId
            ? {
                ...o,
                verificationStatus: nextStatus,
                organizationVerified: nextStatus === 'Verified',
                verificationReason: cleanReason || 'Verified against HR issuer records.'
              }
            : o
        )
      );
      await pushAuditEntry({
        actorRole: currentUser.role,
        actorName: currentUser.name,
        action: nextStatus === 'Verified' ? 'OFFER_VERIFIED' : 'OFFER_REJECTED_FRAUD_FLAG',
        targetId: offerId,
        details:
          nextStatus === 'Verified'
            ? `Verified & counter-signed offer ${offerId} (${target.company}).`
            : `Rejected offer ${offerId} (${target.company}). Reason: ${cleanReason}`
      });
      pushNotification({
        recipientRole: 'candidate',
        title: `Offer ${offerId} ${nextStatus}`,
        message:
          nextStatus === 'Verified'
            ? `${target.company} HR verified and counter-signed your ${target.role} offer.`
            : `${target.company} HR rejected ${offerId}: ${cleanReason}`,
        type: nextStatus === 'Verified' ? 'verified' : 'alert'
      });
      showToast(
        nextStatus === 'Verified'
          ? `Offer ${offerId} verified & signed.`
          : `Offer ${offerId} rejected & flagged.`,
        nextStatus === 'Verified' ? 'success' : 'warning'
      );
      return { ok: true };
    },
    [currentUser, pushAuditEntry, pushNotification, showToast]
  );

  /** Update offer lifecycle status (Offered, Accepted, Declined, Withdrawn, Joined). */
  const updateOfferLifecycleStatus = useCallback(
    async (offerId, lifecycleStatus) => {
      if (!ALLOWED_LIFECYCLE_STATUSES.includes(lifecycleStatus)) {
        return { ok: false, error: 'Invalid lifecycle status.' };
      }
      const target = offersRef.current.find((o) => o.offerId === offerId);
      if (!target) return { ok: false, error: 'Offer not found.' };

      setOffers((prev) =>
        prev.map((o) => (o.offerId === offerId ? { ...o, lifecycleStatus } : o))
      );
      await pushAuditEntry({
        actorRole: currentUser.role,
        actorName: currentUser.name,
        action: 'OFFER_STATUS_UPDATED',
        targetId: offerId,
        details: `Updated lifecycle status for ${target.company} (${target.role}) to "${lifecycleStatus}".`
      });
      showToast(`Offer ${offerId} status updated to ${lifecycleStatus}.`, 'success');
      return { ok: true };
    },
    [currentUser, pushAuditEntry, showToast]
  );

  /** Candidate privacy toggle for competing-offer visibility or CTC disclosure. */
  const toggleOfferConsent = useCallback(
    async (offerId, field) => {
      if (currentUser.role !== 'candidate') {
        showToast('Only the candidate can modify offer privacy consent.', 'error');
        return { ok: false, error: 'Forbidden: Candidate role required.' };
      }
      if (field !== 'consentCompetingCheck' && field !== 'consentSalaryShare') {
        return { ok: false, error: 'Invalid consent field.' };
      }
      const target = offersRef.current.find((o) => o.offerId === offerId);
      if (!target) return { ok: false, error: 'Offer not found.' };

      const nextVal = !target[field];
      setOffers((prev) =>
        prev.map((o) => {
          if (o.offerId !== offerId) return o;
          if (field === 'consentCompetingCheck' && !nextVal) {
            return { ...o, consentCompetingCheck: false, consentSalaryShare: false };
          }
          if (field === 'consentSalaryShare' && nextVal) {
            return { ...o, consentCompetingCheck: true, consentSalaryShare: true };
          }
          return { ...o, [field]: nextVal };
        })
      );
      await pushAuditEntry({
        actorRole: 'candidate',
        actorName: currentUser.name,
        action: 'CONSENT_UPDATED',
        targetId: offerId,
        details: `${field === 'consentCompetingCheck' ? 'Competing-offer check' : 'CTC breakdown sharing'} set to ${nextVal ? 'ENABLED' : 'RESTRICTED'}.`
      });
      showToast(
        `Privacy updated for ${offerId}: ${field === 'consentCompetingCheck' ? 'Competing check' : 'CTC breakdown'} ${nextVal ? 'enabled' : 'locked'}.`,
        'info'
      );
      return { ok: true };
    },
    [currentUser, pushAuditEntry, showToast]
  );

  /** Consent-gated HR competing-offer lookup. */
  const checkCandidateCompetingOffers = useCallback(
    (query) => evaluateCompetingOffersQuery(query, currentUser.role, offersRef.current),
    [currentUser.role]
  );

  /** Dispatch a live consent request notification from HR to the Candidate Portal. */
  const requestCandidateConsent = useCallback(
    async (candidateEmail) => {
      if (currentUser.role !== 'hr') {
        showToast('Only HR accounts can dispatch consent requests.', 'error');
        return { ok: false };
      }
      const cleanEmail = sanitizeEmail(candidateEmail);
      pushNotification({
        recipientRole: 'candidate',
        title: `Consent Request from ${currentUser.company || 'HR'}`,
        message: `${currentUser.name} (${currentUser.company || 'HR'}) requested consent to verify competing offers for ${cleanEmail}.`,
        type: 'info'
      });
      await pushAuditEntry({
        actorRole: 'hr',
        actorName: `${currentUser.name} (${currentUser.company || 'HR'})`,
        action: 'CONSENT_REQUESTED',
        targetId: cleanEmail,
        details: `Dispatched candidate consent request notification to ${cleanEmail}.`
      });
      showToast(`Consent request sent to ${cleanEmail} in Candidate Portal.`, 'success');
      return { ok: true };
    },
    [currentUser, pushAuditEntry, pushNotification, showToast]
  );

  /** Public Verify Lookup stripped of candidate PII and salary data. */
  const publicVerifyOffer = useCallback(
    (query) => formatPublicOfferLookup(query, offersRef.current),
    []
  );

  /** Submit a fraud report starting strictly in "Under Investigation". */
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

  /** Admin adjudication of a fraud report: Confirm Fraud & Blacklist OR Dismiss Report. */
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
      const nextReportStatus = isBlacklist ? 'Blacklisted' : 'Dismissed';
      setFraudReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, status: nextReportStatus, decisionReason: cleanReason } : r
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

  /** Submit a formal appeal against a blacklist ruling. */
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

  /** Admin adjudication of a blacklist appeal: Approve (Reinstate) OR Reject. */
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

  /** Verify cryptographic integrity across every SHA-256 chained audit block. */
  const verifyFullAuditChain = useCallback(async () => {
    const result = await verifyAuditChain(auditTrailRef.current);
    setChainVerification(result);
    showToast(result.reason, result.valid ? 'success' : 'error');
    return result;
  }, [showToast]);

  /** Verify corporate HR email domain against participating corporate registry. */
  const verifyCorporateDomain = useCallback(
    async (company, email) => {
      const key = sanitizeText(company, 80).toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanEmail = sanitizeEmail(email);
      const domain = cleanEmail.includes('@') ? cleanEmail.split('@')[1] : '';
      const expected = OFFICIAL_COMPANY_DOMAINS[key] || '';
      const verified = Boolean(expected && (domain === expected || domain.endsWith(`.${expected}`)));

      await pushAuditEntry({
        actorRole: currentUser.role,
        actorName: currentUser.name,
        action: verified ? 'ORG_DOMAIN_VERIFIED' : 'ORG_DOMAIN_INCONCLUSIVE',
        targetId: domain || 'unknown-domain',
        details: verified
          ? `Verified corporate domain ${domain} matches official registry for ${company}.`
          : `Domain check inconclusive for ${domain || 'missing'} against ${company}.`
      });
      showToast(
        verified
          ? `Corporate domain ${domain} verified for ${company}.`
          : `Domain ${domain || 'missing'} could not be verified automatically.`,
        verified ? 'success' : 'warning'
      );
      return { verified, domain, expected };
    },
    [currentUser, pushAuditEntry, showToast]
  );

  const markNotificationRead = useCallback((id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const roleNotifications = useMemo(
    () => notifications.filter((n) => n.recipientRole === currentUser.role),
    [notifications, currentUser.role]
  );

  const unreadCount = useMemo(
    () => roleNotifications.filter((n) => !n.read).length,
    [roleNotifications]
  );

  const candidateOffers = useMemo(() => {
    if (currentUser.role !== 'candidate') return offers;
    const mine = offers.filter(
      (o) => o.candidateEmail.toLowerCase() === currentUser.email.toLowerCase()
    );
    return mine.length > 0 ? mine : offers.filter((o) => o.candidateId === 'CAND-22B030041');
  }, [offers, currentUser]);

  const pendingVerificationQueue = useMemo(
    () => offers.filter((o) => o.verificationStatus === 'Pending Verification'),
    [offers]
  );

  const value = useMemo(
    () => ({
      currentUser,
      offers,
      candidateOffers,
      pendingVerificationQueue,
      fraudReports,
      blacklist,
      notifications: roleNotifications,
      unreadCount,
      auditTrail,
      chainVerification,
      aiConfig,
      toast,
      setAiConfig,
      showToast,
      switchRole,
      signInUser,
      resetDemoData,
      submitScannedOffer,
      issueOfficialOffer,
      verifyPendingOffer,
      updateOfferLifecycleStatus,
      toggleOfferConsent,
      checkCandidateCompetingOffers,
      requestCandidateConsent,
      publicVerifyOffer,
      submitFraudReport,
      adjudicateFraudReport,
      submitAppeal,
      adjudicateAppeal,
      verifyFullAuditChain,
      verifyCorporateDomain,
      markNotificationRead,
      markAllNotificationsRead
    }),
    [
      currentUser,
      offers,
      candidateOffers,
      pendingVerificationQueue,
      fraudReports,
      blacklist,
      roleNotifications,
      unreadCount,
      auditTrail,
      chainVerification,
      aiConfig,
      toast,
      showToast,
      switchRole,
      signInUser,
      resetDemoData,
      submitScannedOffer,
      issueOfficialOffer,
      verifyPendingOffer,
      updateOfferLifecycleStatus,
      toggleOfferConsent,
      checkCandidateCompetingOffers,
      requestCandidateConsent,
      publicVerifyOffer,
      submitFraudReport,
      adjudicateFraudReport,
      submitAppeal,
      adjudicateAppeal,
      verifyFullAuditChain,
      verifyCorporateDomain,
      markNotificationRead,
      markAllNotificationsRead
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/**
 * Hook to access VeriOffer application state and RBAC-guarded actions.
 *
 * @returns {object} VeriOffer context API.
 */
export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider.');
  }
  return ctx;
}
