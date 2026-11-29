import { memo } from 'react';
import { Download, Eye, Lock } from 'lucide-react';
import {
  downloadOfferCertificate,
  formatINR,
  getBadgeClasses,
  shortHash
} from '../utils/formatters';

const LIFECYCLE_OPTIONS = ['Offered', 'Accepted', 'Declined', 'Withdrawn', 'Joined'];

/**
 * Memoized Candidate Offer card displaying compensation breakdown, lifecycle selector,
 * certificate download, and per-offer granular privacy & consent controls.
 */
export const CandidateOfferCard = memo(function CandidateOfferCard({
  offer,
  compareChecked,
  onToggleCompare,
  onUpdateLifecycle,
  onToggleConsent
}) {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-bold text-slate-900">
                {offer.company} · {offer.role}
              </h4>
              {offer.isDuplicateAlert && (
                <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                  Duplicate Alert
                </span>
              )}
            </div>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              {offer.offerId} · Hash {shortHash(offer.documentHash, 6)}
            </p>
          </div>

          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getBadgeClasses(
              offer.verificationStatus
            )}`}
          >
            {offer.verificationStatus}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs">
          <div>
            <span className="block text-[11px] text-slate-500">Total CTC</span>
            <strong className="text-slate-900">{formatINR(offer.totalCtc)}</strong>
          </div>
          <div>
            <span className="block text-[11px] text-slate-500">Fixed Pay</span>
            <strong className="text-slate-900">{formatINR(offer.fixedPay)}</strong>
          </div>
          <div>
            <span className="block text-[11px] text-slate-500">Variable Pay</span>
            <strong className="text-slate-900">{formatINR(offer.variablePay)}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor={`lifecycle-${offer.offerId}`}
              className="text-xs font-semibold text-slate-700"
            >
              Offer Status:
            </label>
            <select
              id={`lifecycle-${offer.offerId}`}
              value={offer.lifecycleStatus}
              onChange={(e) => onUpdateLifecycle(offer.offerId, e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900"
            >
              {LIFECYCLE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => downloadOfferCertificate(offer)}
              aria-label={`Download verified record for ${offer.offerId}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3 w-3" aria-hidden="true" />
              Receipt
            </button>

            <label
              htmlFor={`compare-${offer.offerId}`}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700"
            >
              <input
                id={`compare-${offer.offerId}`}
                type="checkbox"
                checked={compareChecked}
                onChange={() => onToggleCompare(offer.offerId)}
                className="h-4 w-4 rounded border-slate-300 text-forest-800"
              />
              Compare
            </label>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Lock className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Granular Privacy &amp; Consent Controls
          </p>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-700">
              Allow External HR to verify competing offer existence
            </span>
            <button
              type="button"
              aria-pressed={Boolean(offer.consentCompetingCheck)}
              onClick={() => onToggleConsent(offer.offerId, 'consentCompetingCheck')}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                offer.consentCompetingCheck
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {offer.consentCompetingCheck ? 'Allowed' : 'Locked'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-700">
              Allow Authorized HR to view verified CTC breakdown
            </span>
            <button
              type="button"
              aria-pressed={Boolean(offer.consentSalaryShare)}
              onClick={() => onToggleConsent(offer.offerId, 'consentSalaryShare')}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                offer.consentSalaryShare
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {offer.consentSalaryShare ? 'Shared' : 'Private'}
            </button>
          </div>

          <div className="mt-1 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
              <Eye className="h-3 w-3 text-forest-700" aria-hidden="true" />
              Live HR Preview:
            </span>{' '}
            {!offer.consentCompetingCheck
              ? 'Restricted by Candidate Privacy — External HR sees no company, role, or salary.'
              : !offer.consentSalaryShare
                ? `External HR sees verified ${offer.company} (${offer.role}) status, with CTC hidden.`
                : `External HR sees verified ${offer.company} (${offer.role}) + ${formatINR(
                    offer.totalCtc
                  )} CTC breakdown.`}
          </div>
        </div>
      </div>
    </article>
  );
});
