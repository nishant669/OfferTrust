import { Flag, Gavel, Scale } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BlacklistAppealCard } from './BlacklistAppealCard';
import { FraudReportCard } from './FraudReportCard';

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

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="space-y-6">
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
            <FraudReportCard
              key={report.id}
              report={report}
              isAdmin={isAdmin}
              onAdjudicate={adjudicateFraudReport}
            />
          ))}
        </div>
      </section>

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
            <BlacklistAppealCard
              key={entry.id}
              entry={entry}
              isAdmin={isAdmin}
              onSubmitAppeal={submitAppeal}
              onAdjudicateAppeal={adjudicateAppeal}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
