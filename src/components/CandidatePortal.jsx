import { useCallback, useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CandidateOfferCard } from './CandidateOfferCard';
import { OfferComparison } from './OfferComparison';
import { OfferScanner } from './OfferScanner';

const VERIFICATION_FILTERS = [
  'All',
  'Verified',
  'Pending Verification',
  'Rejected',
  'Expired'
];

/**
 * Module 1: Candidate Portal orchestrating profile metrics, AI Offer Scanner,
 * Verification-Status filtered Offers Manager, and Side-by-Side Comparison Calculator.
 */
export function CandidatePortal() {
  const {
    currentUser,
    candidateOffers,
    offers,
    aiConfig,
    submitScannedOffer,
    updateOfferLifecycleStatus,
    toggleOfferConsent,
    showToast
  } = useApp();

  const [statusFilter, setStatusFilter] = useState('All');
  const [compareIds, setCompareIds] = useState(() =>
    candidateOffers.slice(0, 2).map((o) => o.offerId)
  );

  const verifiedCount = useMemo(
    () => candidateOffers.filter((o) => o.verificationStatus === 'Verified').length,
    [candidateOffers]
  );

  const filteredOffers = useMemo(() => {
    if (statusFilter === 'All') return candidateOffers;
    return candidateOffers.filter((o) => o.verificationStatus === statusFilter);
  }, [candidateOffers, statusFilter]);

  const comparedOffers = useMemo(
    () => candidateOffers.filter((o) => compareIds.includes(o.offerId)),
    [candidateOffers, compareIds]
  );

  const toggleCompare = useCallback((offerId) => {
    setCompareIds((prev) =>
      prev.includes(offerId) ? prev.filter((id) => id !== offerId) : [...prev, offerId]
    );
  }, []);

  return (
    <div className="space-y-6">
      <section
        aria-label="Candidate profile summary"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Student Identity
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900">{currentUser?.name}</h2>
            <p className="text-sm text-slate-600">
              {currentUser?.university || 'IIT Bombay'} · Roll No:{' '}
              <span className="font-mono font-medium text-slate-800">
                {currentUser?.rollNo || currentUser?.id}
              </span>{' '}
              · {currentUser?.email}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] px-4 py-3 text-center">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Trust Score
              </span>
              <strong className="mt-0.5 block text-xl font-bold text-forest-800">
                {currentUser?.trustScore ?? 96}/100
              </strong>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] px-4 py-3 text-center">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Verified Offers
              </span>
              <strong className="mt-0.5 block text-xl font-bold text-slate-900">
                {verifiedCount}
              </strong>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] px-4 py-3 text-center">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Total Tracked
              </span>
              <strong className="mt-0.5 block text-xl font-bold text-slate-900">
                {candidateOffers.length}
              </strong>
            </div>
          </div>
        </div>
      </section>

      <OfferScanner
        offers={offers}
        candidateEmail={currentUser?.email}
        aiConfig={aiConfig}
        onSubmitScanned={submitScannedOffer}
        onNotify={showToast}
      />

      <section
        aria-label="My Verified Offers and Privacy Controls"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              My Verified Offers &amp; Consent Controls
            </h3>
            <p className="text-xs text-slate-500">
              Filter by verification status, track lifecycle stage, download receipts, and control
              HR visibility
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter offers by verification status"
            className="flex flex-wrap gap-1.5"
          >
            {VERIFICATION_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === status
                    ? 'bg-forest-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {filteredOffers.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No offers currently match verification status &ldquo;{statusFilter}&rdquo;.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {filteredOffers.map((offer) => (
              <CandidateOfferCard
                key={offer.offerId}
                offer={offer}
                compareChecked={compareIds.includes(offer.offerId)}
                onToggleCompare={toggleCompare}
                onUpdateLifecycle={updateOfferLifecycleStatus}
                onToggleConsent={toggleOfferConsent}
              />
            ))}
          </div>
        )}
      </section>

      <OfferComparison comparedOffers={comparedOffers} />
    </div>
  );
}
