import { memo, useState } from 'react';
import { ShieldAlert, XCircle } from 'lucide-react';
import { formatTimestamp, getBadgeClasses } from '../utils/formatters';

/**
 * Memoized fraud investigation card with mandatory Admin decision reason controls.
 */
export const FraudReportCard = memo(function FraudReportCard({
  report,
  isAdmin,
  onAdjudicate
}) {
  const [reason, setReason] = useState('');

  return (
    <article className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-800">{report.id}</span>
            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
              {report.targetType}: {report.targetName}
            </span>
            <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-900">
              {report.fraudType}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getBadgeClasses(
                report.status
              )}`}
            >
              {report.status}
            </span>
          </div>

          <p className="text-xs text-slate-700">{report.evidence}</p>
          <p className="text-[11px] text-slate-500">
            Offer ID: <span className="font-mono">{report.offerId}</span> · Reported by{' '}
            {report.reportedBy} · {formatTimestamp(report.createdAt)} · AI Risk:{' '}
            <strong>{report.aiRiskScore}%</strong>
          </p>

          {report.aiFlags?.length > 0 && (
            <ul className="space-y-0.5 pt-1 text-[11px] text-rose-800">
              {report.aiFlags.map((flag) => (
                <li key={flag}>• {flag}</li>
              ))}
            </ul>
          )}

          {report.decisionReason && (
            <p className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
              <strong>Admin Decision Reason:</strong> {report.decisionReason}
            </p>
          )}
        </div>

        {report.status === 'Under Investigation' && (
          <div className="flex flex-col gap-2 lg:w-80">
            <label htmlFor={`decision-reason-${report.id}`} className="sr-only">
              Mandatory Decision Reason for {report.id}
            </label>
            <input
              id={`decision-reason-${report.id}`}
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Mandatory Decision Reason (min 5 chars)..."
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!isAdmin}
                onClick={() => onAdjudicate(report.id, 'Blacklist', reason)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Confirm Fraud &amp; Blacklist
              </button>
              <button
                type="button"
                disabled={!isAdmin}
                onClick={() => onAdjudicate(report.id, 'Dismiss', reason)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Dismiss Report
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
});
