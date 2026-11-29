import { memo, useState } from 'react';
import { CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { formatINR, shortHash } from '../utils/formatters';

/**
 * Memoized Pending Verification Queue allowing HR/Admin to inspect AI flags
 * and either Verify & Sign or Reject & Flag Fraud with a mandatory reason.
 */
export const HRPendingQueue = memo(function HRPendingQueue({
  queue,
  canVerify,
  onVerifyOffer
}) {
  const [rejectReasons, setRejectReasons] = useState({});

  return (
    <section
      aria-label="Pending Verification Queue"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Pending Verification Queue</h3>
          <p className="text-xs text-slate-500">
            Inspect AI risk flags and extracted compensation on candidate-uploaded offers
          </p>
        </div>
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
          {queue.length} Pending
        </span>
      </div>

      {queue.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          All candidate-submitted offers have been reviewed.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {queue.map((offer) => (
            <div
              key={offer.offerId}
              className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4"
            >
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-forest-800">
                      {offer.offerId}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">
                      {offer.company} · {offer.role}
                    </h4>
                    {offer.isDuplicateAlert && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        Duplicate of {offer.duplicateOf}
                      </span>
                    )}
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                      AI Risk: {offer.riskScore}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Candidate: <strong>{offer.candidateName}</strong> ({offer.candidateEmail}) ·
                    CTC: <strong>{formatINR(offer.totalCtc)}</strong> (Fixed{' '}
                    {formatINR(offer.fixedPay)}) · Hash:{' '}
                    <span className="font-mono">{shortHash(offer.documentHash, 6)}</span>
                  </p>
                  {offer.flags?.length > 0 && (
                    <ul className="space-y-1 pt-1">
                      {offer.flags.map((f) => (
                        <li key={f.code} className="text-xs text-rose-700">
                          • <strong>{f.code}:</strong> {f.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-col gap-2 md:w-72">
                  <label htmlFor={`reject-reason-${offer.offerId}`} className="sr-only">
                    Rejection reason for {offer.offerId}
                  </label>
                  <input
                    id={`reject-reason-${offer.offerId}`}
                    type="text"
                    value={rejectReasons[offer.offerId] || ''}
                    onChange={(e) =>
                      setRejectReasons((prev) => ({
                        ...prev,
                        [offer.offerId]: e.target.value
                      }))
                    }
                    placeholder="Mandatory reason if rejecting..."
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!canVerify}
                      onClick={() =>
                        onVerifyOffer(
                          offer.offerId,
                          'Verified',
                          'Verified against corporate registry'
                        )
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Verify &amp; Sign
                    </button>
                    <button
                      type="button"
                      disabled={!canVerify}
                      onClick={() =>
                        onVerifyOffer(
                          offer.offerId,
                          'Rejected',
                          rejectReasons[offer.offerId] || ''
                        )
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject &amp; Flag
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
});
