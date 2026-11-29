import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_OFFERS, ROLE_PROFILES } from '../data/seedData';
import { OFFICIAL_COMPANY_DOMAINS } from '../data/scannerPresets';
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
import { ToastProvider, useToast } from './ToastContext';
import { useAuditAndNotifications } from './useAuditAndNotifications';
import { useGovernanceActions } from './useGovernanceActions';

const AppContext = createContext(null);

function AppStateProvider({ children }) {
  const saved = useMemo(() => loadSavedState(), []);
  const { showToast } = useToast();

  const [currentUser, setCurrentUser] = useState(saved?.currentUser || ROLE_PROFILES.candidate);
  const [offers, setOffers] = useState(saved?.offers || INITIAL_OFFERS);
  const [aiConfig, setAiConfig] = useState({
    provider: 'openai',
    apiKey: '',
    endpoint: '',
    model: ''
  });

  const offersRef = useRef(offers);
  useEffect(() => {
    offersRef.current = offers;
  }, [offers]);

  const {
    notifications,
    roleNotifications,
    unreadCount,
    auditTrail,
    chainVerification,
    pushAuditEntry,
    pushNotification,
    verifyFullAuditChain,
    markNotificationRead,
    markAllNotificationsRead,
    resetAuditAndNotifications
  } = useAuditAndNotifications({ saved, activeRole: currentUser.role, showToast });

  const {
    fraudReports,
    blacklist,
    submitFraudReport,
    adjudicateFraudReport,
    submitAppeal,
    adjudicateAppeal,
    resetGovernance
  } = useGovernanceActions({
    saved,
    currentUser,
    pushAuditEntry,
    pushNotification,
    showToast
  });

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

  const switchRole = useCallback(
    (roleKey) => {
      const profile = ROLE_PROFILES[roleKey];
      if (!profile) return;
      setCurrentUser(profile);
      showToast(`Switched active workspace to ${profile.roleLabel}: ${profile.name}`, 'info');
    },
    [showToast]
  );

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

  const resetDemoData = useCallback(async () => {
    localStorage.removeItem(STORAGE_KEY);
    const freshChain = await buildInitialAuditTrail();
    setCurrentUser(ROLE_PROFILES.candidate);
    setOffers(INITIAL_OFFERS);
    resetGovernance();
    resetAuditAndNotifications(freshChain);
    showToast('Demo state reset to baseline verified dataset.', 'info');
  }, [resetAuditAndNotifications, resetGovernance, showToast]);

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

  const checkCandidateCompetingOffers = useCallback(
    (query) => evaluateCompetingOffersQuery(query, currentUser.role, offersRef.current),
    [currentUser.role]
  );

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

  const publicVerifyOffer = useCallback(
    (query) => formatPublicOfferLookup(query, offersRef.current),
    []
  );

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

  const { candidateOffers, pendingVerificationQueue } = useMemo(() => {
    const emailLower = currentUser.email.toLowerCase();
    const mine = [];
    const fallbackMine = [];
    const pending = [];

    for (const offer of offers) {
      if (offer.verificationStatus === 'Pending Verification') pending.push(offer);
      if (currentUser.role === 'candidate') {
        if (offer.candidateEmail.toLowerCase() === emailLower) mine.push(offer);
        if (offer.candidateId === 'CAND-22B030041') fallbackMine.push(offer);
      }
    }

    return {
      candidateOffers:
        currentUser.role !== 'candidate' ? offers : mine.length > 0 ? mine : fallbackMine,
      pendingVerificationQueue: pending
    };
  }, [offers, currentUser]);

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
 * Root state provider for VeriOffer managing RBAC, cryptographic offer verification,
 * consent-gated HR checks, chained SHA-256 audit logs, and fraud/appeals governance.
 */
export function AppProvider({ children }) {
  return (
    <ToastProvider>
      <AppStateProvider>{children}</AppStateProvider>
    </ToastProvider>
  );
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
