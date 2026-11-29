import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  Lock,
  Scale,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Upload
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { analyzeOfferWithOptionalAI, SCANNER_DEMO_PRESETS } from '../utils/aiEngine';
import { formatINR, getBadgeClasses, shortHash } from '../utils/formatters';

const LIFECYCLE_OPTIONS = ['Offered', 'Accepted', 'Declined', 'Withdrawn', 'Joined'];

/**
 * Module 1: Candidate Portal with Profile Header, AI Offer Letter Scanner & OCR Extractor,
 * Verified Offers Manager, Side-by-Side Comparison, and Granular Privacy & Consent Controls.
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

  const [rawText, setRawText] = useState(SCANNER_DEMO_PRESETS.genuine.text);
  const [fileName, setFileName] = useState(SCANNER_DEMO_PRESETS.genuine.fileName);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [compareIds, setCompareIds] = useState(() =>
    candidateOffers.slice(0, 2).map((o) => o.offerId)
  );

  const verifiedCount = useMemo(
    () => candidateOffers.filter((o) => o.verificationStatus === 'Verified').length,
    [candidateOffers]
  );

  const comparedOffers = useMemo(
    () => candidateOffers.filter((o) => compareIds.includes(o.offerId)),
    [candidateOffers, compareIds]
  );

  const handlePresetClick = async (presetKey) => {
    const preset = SCANNER_DEMO_PRESETS[presetKey];
    if (!preset) return;
    setRawText(preset.text);
    setFileName(preset.fileName);
    setScanning(true);
    try {
      const result = await analyzeOfferWithOptionalAI({
        rawText: preset.text,
        fileName: preset.fileName,
        existingOffers: offers,
        candidateEmail: currentUser?.email,
        aiConfig
      });
      setScanResult(result);
    } finally {
      setScanning(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    try {
      if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
        const text = await file.text();
        setRawText(text);
        showToast(`Loaded ${file.name} into AI OCR Scanner.`, 'info');
      } else {
        const extracted = await file.text().catch(() => '');
        const printable = extracted.replace(/[^\x20-\x7E\n]/g, ' ').trim();
        if (printable.length > 40 && /company|ctc|role|offer/i.test(printable)) {
          setRawText(printable.slice(0, 8000));
          showToast(`Extracted readable text from ${file.name}.`, 'info');
        } else {
          showToast(
            `Attached ${file.name}. Paste or verify extracted text below to run OCR & SHA-256 scan.`,
            'info'
          );
        }
      }
    } catch {
      showToast('Could not read file locally; paste offer text below.', 'warning');
    }
  };

  const handleRunScan = async (e) => {
    e.preventDefault();
    if (!rawText.trim()) {
      showToast('Please paste offer text or pick a 1-click sample preset.', 'warning');
      return;
    }
    setScanning(true);
    try {
      const result = await analyzeOfferWithOptionalAI({
        rawText,
        fileName,
        existingOffers: offers,
        candidateEmail: currentUser?.email,
        aiConfig
      });
      setScanResult(result);
    } finally {
      setScanning(false);
    }
  };

  const handleSubmitScanned = async () => {
    if (!scanResult) return;
    const res = await submitScannedOffer(scanResult);
    if (res?.ok) {
      setScanResult(null);
    }
  };

  const toggleCompare = (offerId) => {
    setCompareIds((prev) =>
      prev.includes(offerId) ? prev.filter((id) => id !== offerId) : [...prev, offerId]
    );
  };

  return (
    <div className="space-y-6">
      {/* Candidate Profile Header */}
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

      {/* AI Offer Letter Scanner & OCR Extractor */}
      <section
        aria-label="AI Offer Letter Scanner and OCR Extractor"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-forest-900 p-2.5 text-emerald-300">
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                AI Offer Letter Scanner &amp; OCR Extractor
              </h3>
              <p className="text-xs text-slate-500">
                Extracts compensation, verifies HR domain &amp; CTC math, computes SHA-256 hash,
                and flags duplicates
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handlePresetClick('genuine')}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Sample Genuine Offer
            </button>
            <button
              type="button"
              onClick={() => handlePresetClick('fake')}
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
            >
              Sample Fake / Tampered Offer
            </button>
            <button
              type="button"
              onClick={() => handlePresetClick('duplicate')}
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              Sample Duplicate Offer
            </button>
          </div>
        </div>

        <form onSubmit={handleRunScan} className="mt-4 grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label
                htmlFor="offer-file-upload"
                className="block text-xs font-semibold text-slate-700"
              >
                Upload Offer Letter (PDF, PNG, JPG, or TXT)
              </label>
              <div className="mt-1 flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-[#FAF9F6] px-4 py-3">
                <Upload className="h-4 w-4 text-forest-700" aria-hidden="true" />
                <input
                  id="offer-file-upload"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-forest-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Active document: <span className="font-mono">{fileName}</span>
              </p>
            </div>

            <div>
              <label
                htmlFor="offer-ocr-textarea"
                className="block text-xs font-semibold text-slate-700"
              >
                Offer Letter Text / OCR Buffer
              </label>
              <textarea
                id="offer-ocr-textarea"
                rows={8}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste offer letter text here..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs text-slate-800"
              />
            </div>

            <button
              type="submit"
              disabled={scanning}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {scanning ? 'Running SHA-256 & AI Analysis…' : 'Scan & Analyze Offer Authenticity'}
            </button>
          </div>

          {/* Scan Diagnostic Panel */}
          <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
            {!scanResult ? (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <FileText className="h-10 w-10 text-slate-300" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  Ready for Cryptographic &amp; AI Fraud Inspection
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Click any 1-click preset above or paste an offer letter and run the scanner to
                  extract fields and compute SHA-256 integrity.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {scanResult.analysisMode}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">
                      {scanResult.parsed?.company} — {scanResult.parsed?.role}
                    </h4>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${
                      scanResult.riskScore >= 45
                        ? 'border-rose-200 bg-rose-50 text-rose-800'
                        : scanResult.riskScore >= 20
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    AI Fraud Risk: {scanResult.riskScore}% ({scanResult.riskLevel})
                  </span>
                </div>

                {scanResult.duplicateCheck?.isDuplicate && (
                  <div
                    role="alert"
                    className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
                  >
                    <div className="flex items-center gap-2 font-bold">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                      Automated Duplicate Offer Alert
                    </div>
                    <ul className="mt-1 list-disc pl-5">
                      {scanResult.duplicateCheck.matchReasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <dl className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Unique Offer ID</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {scanResult.parsed?.offerId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">HR Email</dt>
                    <dd className="truncate font-mono font-semibold text-slate-900">
                      {scanResult.parsed?.hrEmail || 'Not detected'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Total CTC</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatINR(scanResult.parsed?.totalCtc)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Fixed / Variable</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatINR(scanResult.parsed?.fixedPay)} /{' '}
                      {formatINR(scanResult.parsed?.variablePay)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Web Crypto SHA-256 Digest</dt>
                    <dd className="mt-0.5 break-all font-mono text-[11px] text-forest-800">
                      {scanResult.documentHash}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Red-Flag Diagnostics</p>
                  {scanResult.flags?.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      All deterministic checks passed (Corporate domain, CTC math, Signatory).
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {scanResult.flags.map((flag) => (
                        <li
                          key={flag.code}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
                        >
                          <strong className="font-semibold">{flag.code}:</strong> {flag.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSubmitScanned}
                  className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Submit Offer to Verification Queue
                </button>
              </div>
            )}
          </div>
        </form>
      </section>

      {/* My Verified Offers Manager + Granular Consent Controls */}
      <section
        aria-label="My Verified Offers and Privacy Controls"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              My Verified Offers &amp; Consent Controls
            </h3>
            <p className="text-xs text-slate-500">
              Track verification status, update lifecycle stage, and control exactly what external
              HR teams can see
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Select 2+ offers to compare below
          </span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {candidateOffers.map((offer) => {
            const compareChecked = compareIds.includes(offer.offerId);
            return (
              <article
                key={offer.offerId}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4"
              >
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
                        onChange={(e) => updateOfferLifecycleStatus(offer.offerId, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900"
                      >
                        {LIFECYCLE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label
                      htmlFor={`compare-${offer.offerId}`}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700"
                    >
                      <input
                        id={`compare-${offer.offerId}`}
                        type="checkbox"
                        checked={compareChecked}
                        onChange={() => toggleCompare(offer.offerId)}
                        className="h-4 w-4 rounded border-slate-300 text-forest-800"
                      />
                      Compare
                    </label>
                  </div>

                  {/* Granular Privacy & Consent Controls */}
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
                        onClick={() => toggleOfferConsent(offer.offerId, 'consentCompetingCheck')}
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
                        onClick={() => toggleOfferConsent(offer.offerId, 'consentSalaryShare')}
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
          })}
        </div>
      </section>

      {/* Side-by-Side Offer Comparison Calculator */}
      <section
        aria-label="Side-by-Side Offer Comparison Calculator"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Scale className="h-5 w-5 text-forest-700" aria-hidden="true" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Side-by-Side Offer Comparison Calculator
            </h3>
            <p className="text-xs text-slate-500">
              Compare verified fixed-pay ratio, variable component, and risk score across selected
              offers
            </p>
          </div>
        </div>

        {comparedOffers.length < 2 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Select at least two offers above using the Compare checkbox to evaluate compensation
            side by side.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Metric</th>
                  {comparedOffers.map((o) => (
                    <th key={o.offerId} className="px-3 py-2 font-bold text-slate-900">
                      {o.company} ({o.role})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-600">Total Annual CTC</td>
                  {comparedOffers.map((o) => (
                    <td key={o.offerId} className="px-3 py-2.5 font-bold text-forest-900">
                      {formatINR(o.totalCtc)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-600">Fixed Base Pay</td>
                  {comparedOffers.map((o) => (
                    <td key={o.offerId} className="px-3 py-2.5 text-slate-900">
                      {formatINR(o.fixedPay)} (
                      {o.totalCtc > 0 ? Math.round((o.fixedPay / o.totalCtc) * 100) : 0}%)
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-600">Variable / Bonus</td>
                  {comparedOffers.map((o) => (
                    <td key={o.offerId} className="px-3 py-2.5 text-slate-900">
                      {formatINR(o.variablePay)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-medium text-slate-600">Verification &amp; Risk</td>
                  {comparedOffers.map((o) => (
                    <td key={o.offerId} className="px-3 py-2.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-semibold ${getBadgeClasses(
                          o.verificationStatus
                        )}`}
                      >
                        {o.verificationStatus}
                      </span>{' '}
                      <span className="ml-1 text-slate-500">({o.riskScore}% risk)</span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
