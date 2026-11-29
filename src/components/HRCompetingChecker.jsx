import { memo, useState } from 'react';
import { Lock, Search, Send, Unlock } from 'lucide-react';
import { formatINR, getBadgeClasses } from '../utils/formatters';

/**
 * Memoized Consent-Gated Competing Offer Checker for HR professionals.
 */
export const HRCompetingChecker = memo(function HRCompetingChecker({
  isHR,
  onCheckCompetingOffers,
  onRequestConsent
}) {
  const [searchQuery, setSearchQuery] = useState('ananya.verma@iitb.ac.in');
  const [competingReport, setCompetingReport] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setCompetingReport(onCheckCompetingOffers(searchQuery));
  };

  const runQuickLookup = (query) => {
    setSearchQuery(query);
    setCompetingReport(onCheckCompetingOffers(query));
  };

  return (
    <section
      aria-label="Consent-Gated Competing Offer Checker"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
        <Search className="h-5 w-5 text-forest-700" aria-hidden="true" />
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Consent-Gated Competing Offer Checker
          </h3>
          <p className="text-xs text-slate-500">
            Verify whether a candidate holds competing offers—strictly governed by candidate consent
            switches
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <label htmlFor="hr-consent-search" className="sr-only">
          Candidate Email or Candidate ID
        </label>
        <input
          id="hr-consent-search"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Candidate Email or ID (e.g., ananya.verma@iitb.ac.in)"
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
        />
        <button
          type="submit"
          className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
        >
          Check Offers
        </button>
      </form>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        <span>Quick lookup:</span>
        <button
          type="button"
          onClick={() => runQuickLookup('ananya.verma@iitb.ac.in')}
          className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-200"
        >
          ananya.verma@iitb.ac.in
        </button>
        <button
          type="button"
          onClick={() => runQuickLookup('rohan.kulkarni@nitk.edu.in')}
          className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-200"
        >
          rohan.kulkarni@nitk.edu.in
        </button>
      </div>

      {competingReport && (
        <div className="mt-4 space-y-3">
          {!competingReport.authorized ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {competingReport.error}
            </div>
          ) : competingReport.results.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 text-center text-xs text-slate-500">
              No candidate records matched &ldquo;{searchQuery}&rdquo;.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
                <div>
                  <strong className="text-slate-900">
                    {competingReport.candidate?.candidateName}
                  </strong>{' '}
                  <span className="text-slate-500">
                    ({competingReport.candidate?.candidateEmail})
                  </span>
                </div>
                {competingReport.hasAnyLocked && isHR && (
                  <button
                    type="button"
                    onClick={() => onRequestConsent(competingReport.candidate?.candidateEmail)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                  >
                    <Send className="h-3 w-3" aria-hidden="true" />
                    Request Candidate Consent
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {competingReport.results.map((item) =>
                  item.locked ? (
                    <div
                      key={item.offerId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                    >
                      <div className="flex items-center gap-2 text-slate-700">
                        <Lock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                        <div>
                          <strong className="block font-semibold text-slate-900">
                            Restricted by Candidate Privacy
                          </strong>
                          <span className="text-[11px] text-slate-500">
                            Offer {item.offerId} existence and compensation are locked by candidate
                            consent.
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={item.offerId}
                      className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <Unlock className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                          {item.company} — {item.role}
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getBadgeClasses(
                            item.verificationStatus
                          )}`}
                        >
                          {item.verificationStatus} · {item.lifecycleStatus}
                        </span>
                      </div>
                      <div className="mt-1.5 text-slate-700">
                        {item.salaryAuthorized ? (
                          <span>
                            Authorized CTC Breakdown: <strong>{formatINR(item.totalCtc)}</strong>{' '}
                            (Fixed {formatINR(item.fixedPay)} + Variable{' '}
                            {formatINR(item.variablePay)})
                          </span>
                        ) : (
                          <span className="italic text-slate-500">
                            Competing offer confirmed; compensation breakdown hidden by candidate
                            privacy.
                          </span>
                        )}
                      </div>
                    </div>
                  )
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
});
