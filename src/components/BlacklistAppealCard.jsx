import { memo, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { getBadgeClasses } from '../utils/formatters';

/**
 * Memoized Blacklist & Appeals ledger card supporting appeal submission and Admin rulings.
 */
export const BlacklistAppealCard = memo(function BlacklistAppealCard({
  entry,
  isAdmin,
  onSubmitAppeal,
  onAdjudicateAppeal
}) {
  const [appealText, setAppealText] = useState('');
  const [decisionReason, setDecisionReason] = useState('');

  return (
    <article className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold text-slate-900">{entry.id}</span>
          <strong className="text-sm text-slate-900">{entry.entityName}</strong>
          <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {entry.entityType}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getBadgeClasses(
              entry.status
            )}`}
          >
            {entry.status}
          </span>
          {entry.appealStatus !== 'None' && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getBadgeClasses(
                entry.appealStatus
              )}`}
            >
              {entry.appealStatus}
            </span>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs text-slate-700">
        <strong>Blacklist Reason:</strong> {entry.reason}
      </p>

      {entry.appealExplanation && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
          <strong className="block font-semibold">Formal Appeal Explanation:</strong>
          <p className="mt-1">{entry.appealExplanation}</p>
        </div>
      )}

      {entry.appealDecisionReason && (
        <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
          <strong>Permanent Appeal Ruling:</strong> {entry.appealDecisionReason}
        </div>
      )}

      {entry.status === 'Blacklisted' && entry.appealStatus === 'None' && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label htmlFor={`appeal-input-${entry.id}`} className="sr-only">
            Submit appeal explanation for {entry.id}
          </label>
          <input
            id={`appeal-input-${entry.id}`}
            type="text"
            value={appealText}
            onChange={(e) => setAppealText(e.target.value)}
            placeholder="Enter appeal explanation and evidence reference (min 10 chars)..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          />
          <button
            type="button"
            onClick={() => onSubmitAppeal(entry.id, appealText)}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Submit Formal Appeal
          </button>
        </div>
      )}

      {entry.appealStatus === 'Appeal Submitted' && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor={`appeal-decision-${entry.id}`} className="sr-only">
            Appeal decision reason for {entry.id}
          </label>
          <input
            id={`appeal-decision-${entry.id}`}
            type="text"
            value={decisionReason}
            onChange={(e) => setDecisionReason(e.target.value)}
            placeholder="Mandatory Admin appeal ruling reason..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!isAdmin}
              onClick={() => onAdjudicateAppeal(entry.id, 'Approve', decisionReason)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Appeal Approved (Reinstate)
            </button>
            <button
              type="button"
              disabled={!isAdmin}
              onClick={() => onAdjudicateAppeal(entry.id, 'Reject', decisionReason)}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Appeal Rejected
            </button>
          </div>
        </div>
      )}
    </article>
  );
});
