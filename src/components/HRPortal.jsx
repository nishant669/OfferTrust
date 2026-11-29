import { useMemo, useState } from 'react';
import { BadgeCheck, Building2, FilePlus2, Globe } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getBadgeClasses } from '../utils/formatters';
import { HRCompetingChecker } from './HRCompetingChecker';
import { HRPendingQueue } from './HRPendingQueue';

const LIFECYCLE_OPTIONS = ['Offered', 'Accepted', 'Declined', 'Withdrawn', 'Joined'];

/**
 * Module 2: HR & Company Portal featuring Verified Organization Banner with live
 * domain check, SHA-256 Official Offer Issuance, Pending Verification Queue,
 * Consent-Gated Competing Offer Checker, and Lifecycle Tracking.
 */
export function HRPortal() {
  const {
    currentUser,
    offers,
    pendingVerificationQueue,
    issueOfficialOffer,
    verifyPendingOffer,
    updateOfferLifecycleStatus,
    checkCandidateCompetingOffers,
    requestCandidateConsent,
    verifyCorporateDomain,
    switchRole
  } = useApp();

  const [issueForm, setIssueForm] = useState({
    candidateEmail: 'ananya.verma@iitb.ac.in',
    candidateName: 'Ananya Verma',
    role: 'SDE-1',
    totalCtc: '2950000',
    fixedPay: '2450000',
    variablePay: '500000',
    joiningDate: '2026-07-15'
  });

  const isHR = currentUser?.role === 'hr';
  const canVerify = isHR || currentUser?.role === 'admin';

  const issuedByCompanyCount = useMemo(
    () =>
      offers.filter(
        (o) =>
          o.source === 'HR Issued' &&
          (!currentUser?.company || o.company.toLowerCase() === currentUser.company.toLowerCase())
      ).length,
    [offers, currentUser?.company]
  );

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    await issueOfficialOffer({
      ...issueForm,
      company: currentUser?.company || 'Flipkart'
    });
  };

  return (
    <div className="space-y-6">
      {/* Verified Organization Banner */}
      <section
        aria-label="Verified Organization Banner"
        className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-forest-950 to-forest-800 p-6 text-white shadow-xs"
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/40">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                Verified Corporate Issuer
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-xs text-emerald-100">
                Domain: {currentUser?.domain || 'flipkart.com'}
              </span>
              <button
                type="button"
                onClick={() =>
                  verifyCorporateDomain(
                    currentUser?.company || 'Flipkart',
                    currentUser?.email || 'campus-hiring@flipkart.com'
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/40"
              >
                <Globe className="h-3 w-3" aria-hidden="true" />
                Verify Org Domain
              </button>
            </div>
            <h2 className="mt-2.5 text-xl font-bold">
              {currentUser?.company || 'Flipkart'} — Talent &amp; Offer Governance
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100/80">
              Official offers issued here are auto-signed with Web Crypto SHA-256 and logged to the
              immutable VeriOffer audit chain.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/10 px-4 py-3 text-center backdrop-blur-xs">
              <span className="block text-[11px] uppercase tracking-wide text-emerald-200">
                Issued Offers
              </span>
              <strong className="mt-0.5 block text-xl font-bold">{issuedByCompanyCount}</strong>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3 text-center backdrop-blur-xs">
              <span className="block text-[11px] uppercase tracking-wide text-emerald-200">
                Pending Review
              </span>
              <strong className="mt-0.5 block text-xl font-bold">
                {pendingVerificationQueue.length}
              </strong>
            </div>
          </div>
        </div>

        {!isHR && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-500/20 px-4 py-2.5 text-xs text-amber-100 ring-1 ring-amber-400/40">
            <span>
              You are viewing HR Portal in read-only preview as{' '}
              <strong>{currentUser?.roleLabel}</strong>. Switch to HR role to issue or verify offers.
            </span>
            <button
              type="button"
              onClick={() => switchRole('hr')}
              className="rounded-lg bg-white px-3 py-1 font-semibold text-forest-950 hover:bg-emerald-50"
            >
              Switch to HR / Company
            </button>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Issue Official Offer Letter Form */}
        <section
          aria-label="Issue Official Offer Letter"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <FilePlus2 className="h-5 w-5 text-forest-700" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-slate-900">Issue Official Offer Letter</h3>
              <p className="text-xs text-slate-500">
                Generates Unique Offer ID, SHA-256 signature, and delivers directly to Candidate
              </p>
            </div>
          </div>

          <form onSubmit={handleIssueSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="hr-cand-email" className="block text-xs font-semibold text-slate-700">
                Candidate Email
              </label>
              <input
                id="hr-cand-email"
                type="email"
                required
                value={issueForm.candidateEmail}
                onChange={(e) =>
                  setIssueForm((prev) => ({ ...prev, candidateEmail: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="hr-cand-name" className="block text-xs font-semibold text-slate-700">
                Candidate Name
              </label>
              <input
                id="hr-cand-name"
                type="text"
                required
                value={issueForm.candidateName}
                onChange={(e) =>
                  setIssueForm((prev) => ({ ...prev, candidateName: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="hr-role" className="block text-xs font-semibold text-slate-700">
                Job Role
              </label>
              <input
                id="hr-role"
                type="text"
                required
                value={issueForm.role}
                onChange={(e) => setIssueForm((prev) => ({ ...prev, role: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="hr-joining" className="block text-xs font-semibold text-slate-700">
                Joining Date
              </label>
              <input
                id="hr-joining"
                type="date"
                required
                value={issueForm.joiningDate}
                onChange={(e) =>
                  setIssueForm((prev) => ({ ...prev, joiningDate: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="hr-ctc" className="block text-xs font-semibold text-slate-700">
                Total CTC (INR)
              </label>
              <input
                id="hr-ctc"
                type="number"
                min="100000"
                required
                value={issueForm.totalCtc}
                onChange={(e) => setIssueForm((prev) => ({ ...prev, totalCtc: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="hr-fixed" className="block text-xs font-semibold text-slate-700">
                  Fixed Pay
                </label>
                <input
                  id="hr-fixed"
                  type="number"
                  min="0"
                  required
                  value={issueForm.fixedPay}
                  onChange={(e) =>
                    setIssueForm((prev) => ({ ...prev, fixedPay: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="hr-variable" className="block text-xs font-semibold text-slate-700">
                  Variable
                </label>
                <input
                  id="hr-variable"
                  type="number"
                  min="0"
                  required
                  value={issueForm.variablePay}
                  onChange={(e) =>
                    setIssueForm((prev) => ({ ...prev, variablePay: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!isHR}
              className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Issue &amp; SHA-256 Sign Official Offer
            </button>
          </form>
        </section>

        <HRCompetingChecker
          isHR={isHR}
          onCheckCompetingOffers={checkCandidateCompetingOffers}
          onRequestConsent={requestCandidateConsent}
        />
      </div>

      <HRPendingQueue
        queue={pendingVerificationQueue}
        canVerify={canVerify}
        onVerifyOffer={verifyPendingOffer}
      />

      <section
        aria-label="HR Offer Lifecycle Tracking"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h3 className="text-base font-bold text-slate-900">
          Update Offer Lifecycle Status (Audit-Logged)
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Offer ID</th>
                <th className="py-2 px-3 font-semibold">Company / Role</th>
                <th className="py-2 px-3 font-semibold">Candidate</th>
                <th className="py-2 px-3 font-semibold">Verification</th>
                <th className="py-2 pl-3 font-semibold">Lifecycle Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {offers.slice(0, 7).map((offer) => (
                <tr key={offer.offerId}>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-slate-800">
                    {offer.offerId}
                  </td>
                  <td className="px-3 py-2.5 text-slate-900">
                    {offer.company} · {offer.role}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{offer.candidateName}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 font-semibold ${getBadgeClasses(
                        offer.verificationStatus
                      )}`}
                    >
                      {offer.verificationStatus}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3">
                    <label htmlFor={`hr-status-${offer.offerId}`} className="sr-only">
                      Lifecycle status for {offer.offerId}
                    </label>
                    <select
                      id={`hr-status-${offer.offerId}`}
                      value={offer.lifecycleStatus}
                      onChange={(e) => updateOfferLifecycleStatus(offer.offerId, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900"
                    >
                      {LIFECYCLE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
