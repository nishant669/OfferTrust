import { useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Gavel,
  Scale,
  ShieldAlert,
  XCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatTimestamp, getBadgeClasses } from '../utils/formatters';

/**
 * Module 5: Blacklist & Fraud Reporting Governance System.
 * Enforces investigation before blacklisting, mandatory decision reasons,
 * and formal appeals & reinstatement adjudication.
 */
export function BlacklistAdminPortal({ onOpenReportModal }) {
  const {
    currentUser,
    fraudReports,
    blacklist,
    adjudicateFraudReport,
    submitAppeal,
    adjudicateAppeal,
    switchRole
  } = useApp();

  const [reportReasons, setReportReasons] = useState({});
  const [appealTexts, setAppealTexts] = useState({});
  const [appealDecisionReasons, setAppealDecisionReasons] = useState({});

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">
            Accountability &amp; Due Process
          </span>
          <h2 className="mt-0.5 text-lg font-bold text-slate-900">
            Fraud Investigation, Blacklist &amp; Appeals Ledger
          </h2>
          <p className="text-xs text-slate-600">
            Every report enters Under Investigation first. Blacklisting and appeal rulings require
            Admin verification and a permanent decision reason.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isAdmin && (
            <button
              type="button"
              onClick={() => switchRole('admin')}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Switch to Placement Admin
            </button>
          )}
          <button
            type="button"
            onClick={onOpenReportModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            Report Fake / Misleading Offer
          </button>
        </div>
      </section>

      {/* Investigation & Review Queue */}
      <section
        aria-label="Fraud Investigation and Review Queue"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Gavel className="h-5 w-5 text-forest-700" aria-hidden="true" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Investigation &amp; Review Queue
            </h3>
            <p className="text-xs text-slate-500">
              Inspect evidence and AI Risk Flags before confirming fraud or dismissing a report
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {fraudReports.map((report) => (
            <article
              key={report.id}
              className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4"
            >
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
                      value={reportReasons[report.id] || ''}
                      onChange={(e) =>
                        setReportReasons((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      placeholder="Mandatory Decision Reason (min 5 chars)..."
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() =>
                          adjudicateFraudReport(
                            report.id,
                            'Blacklist',
                            reportReasons[report.id] || ''
                          )
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        Confirm Fraud &amp; Blacklist
                      </button>
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() =>
                          adjudicateFraudReport(
                            report.id,
                            'Dismiss',
                            reportReasons[report.id] || ''
                          )
                        }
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
          ))}
        </div>
      </section>

      {/* Blacklist & Appeals Ledger */}
      <section
        aria-label="Blacklist and Appeals Management"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Scale className="h-5 w-5 text-forest-700" aria-hidden="true" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Blacklist Registry &amp; Appeals Workflow
            </h3>
            <p className="text-xs text-slate-500">
              Flagged entities may submit formal appeals with explanations; Admins issue permanent
              reinstatement or rejection rulings
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {blacklist.map((entry) => (
            <article
              key={entry.id}
              className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4"
            >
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

              {/* Submit Appeal Form (when no appeal active yet) */}
              {entry.status === 'Blacklisted' && entry.appealStatus === 'None' && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <label htmlFor={`appeal-input-${entry.id}`} className="sr-only">
                    Submit appeal explanation for {entry.id}
                  </label>
                  <input
                    id={`appeal-input-${entry.id}`}
                    type="text"
                    value={appealTexts[entry.id] || ''}
                    onChange={(e) =>
                      setAppealTexts((prev) => ({ ...prev, [entry.id]: e.target.value }))
                    }
                    placeholder="Enter appeal explanation and evidence reference (min 10 chars)..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => submitAppeal(entry.id, appealTexts[entry.id] || '')}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Submit Formal Appeal
                  </button>
                </div>
              )}

              {/* Admin Appeal Adjudication Controls */}
              {entry.appealStatus === 'Appeal Submitted' && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <label htmlFor={`appeal-decision-${entry.id}`} className="sr-only">
                    Appeal decision reason for {entry.id}
                  </label>
                  <input
                    id={`appeal-decision-${entry.id}`}
                    type="text"
                    value={appealDecisionReasons[entry.id] || ''}
                    onChange={(e) =>
                      setAppealDecisionReasons((prev) => ({
                        ...prev,
                        [entry.id]: e.target.value
                      }))
                    }
                    placeholder="Mandatory Admin appeal ruling reason..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={() =>
                        adjudicateAppeal(
                          entry.id,
                          'Approve',
                          appealDecisionReasons[entry.id] || ''
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Appeal Approved (Reinstate)
                    </button>
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={() =>
                        adjudicateAppeal(
                          entry.id,
                          'Reject',
                          appealDecisionReasons[entry.id] || ''
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Appeal Rejected
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
