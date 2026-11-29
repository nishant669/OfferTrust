import { memo, useState } from 'react';
import { Building2, FilePlus2 } from 'lucide-react';

/**
 * Memoized form allowing verified HR accounts to issue SHA-256 signed official offers.
 */
export const HROfferIssueForm = memo(function HROfferIssueForm({
  isHR,
  company,
  onIssueOffer
}) {
  const [issueForm, setIssueForm] = useState({
    candidateEmail: 'ananya.verma@iitb.ac.in',
    candidateName: 'Ananya Verma',
    role: 'SDE-1',
    totalCtc: '2950000',
    fixedPay: '2450000',
    variablePay: '500000',
    joiningDate: '2026-07-15'
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onIssueOffer({ ...issueForm, company: company || 'Flipkart' });
  };

  return (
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

      <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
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
            onChange={(e) => setIssueForm((prev) => ({ ...prev, joiningDate: e.target.value }))}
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
              onChange={(e) => setIssueForm((prev) => ({ ...prev, fixedPay: e.target.value }))}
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
              onChange={(e) => setIssueForm((prev) => ({ ...prev, variablePay: e.target.value }))}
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
  );
});
