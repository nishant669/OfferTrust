import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * Modal allowing Candidates and HR professionals to report fake or misleading offers.
 * Every report enters "Under Investigation" first—never instant blacklisting.
 */
export function ReportFraudModal({ isOpen, onClose, onSubmitted }) {
  const { submitFraudReport } = useApp();
  const [targetType, setTargetType] = useState('HR');
  const [targetName, setTargetName] = useState('');
  const [offerId, setOfferId] = useState('');
  const [fraudType, setFraudType] = useState('Fake Letter');
  const [evidence, setEvidence] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const targetTypeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    targetTypeRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const combinedEvidence = attachmentName
      ? `${evidence} [Attached Evidence File: ${attachmentName}]`
      : evidence;

    const res = await submitFraudReport({
      targetType,
      targetName,
      offerId,
      fraudType,
      evidence: combinedEvidence
    });

    if (res?.ok) {
      setTargetName('');
      setOfferId('');
      setEvidence('');
      setAttachmentName('');
      if (typeof onSubmitted === 'function') onSubmitted();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-fraud-title"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-rose-50 p-2 text-rose-700">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="report-fraud-title" className="text-lg font-bold text-slate-900">
                Report Fake or Misleading Offer
              </h2>
              <p className="text-xs text-slate-500">
                Evidence-backed investigation before any blacklist decision
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Report Fraud modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fraud-target-type" className="block text-xs font-semibold text-slate-700">
                Target Entity Type
              </label>
              <select
                ref={targetTypeRef}
                id="fraud-target-type"
                value={targetType}
                onChange={(e) => setTargetType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Candidate">Candidate</option>
                <option value="HR">HR Professional</option>
                <option value="Company">Company / Agency</option>
              </select>
            </div>

            <div>
              <label htmlFor="fraud-type" className="block text-xs font-semibold text-slate-700">
                Fraud Category
              </label>
              <select
                id="fraud-type"
                value={fraudType}
                onChange={(e) => setFraudType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Fake Letter">Fake Letter</option>
                <option value="Inflated CTC">Inflated CTC</option>
                <option value="Spoofed Domain">Spoofed Domain</option>
                <option value="Offer Reneging">Offer Reneging</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fraud-target-name" className="block text-xs font-semibold text-slate-700">
                Target Email or Entity Name
              </label>
              <input
                id="fraud-target-name"
                type="text"
                required
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                placeholder="e.g., hr.fake@gmail.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="fraud-offer-id" className="block text-xs font-semibold text-slate-700">
                Related Offer ID
              </label>
              <input
                id="fraud-offer-id"
                type="text"
                value={offerId}
                onChange={(e) => setOfferId(e.target.value)}
                placeholder="e.g., VO-2026-9910"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="fraud-evidence" className="block text-xs font-semibold text-slate-700">
              Evidence &amp; Detailed Description
            </label>
            <textarea
              id="fraud-evidence"
              required
              rows={3}
              minLength={10}
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="Describe spoofed email headers, CTC discrepancies, or payment solicitation..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="fraud-file" className="block text-xs font-semibold text-slate-700">
              Attach Supporting File (Optional)
            </label>
            <input
              id="fraud-file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
              className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
            >
              Submit for Investigation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
