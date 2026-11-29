import { memo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  ScanSearch,
  Sparkles,
  Upload
} from 'lucide-react';
import { analyzeOfferWithOptionalAI, SCANNER_DEMO_PRESETS } from '../utils/aiEngine';
import { formatINR } from '../utils/formatters';

/**
 * AI Offer Letter Scanner & OCR Extractor with 1-click presets, Web Crypto SHA-256
 * hashing, deterministic/live risk diagnostics, and duplicate offer detection.
 */
export const OfferScanner = memo(function OfferScanner({
  offers,
  candidateEmail,
  aiConfig,
  onSubmitScanned,
  onNotify
}) {
  const [rawText, setRawText] = useState(SCANNER_DEMO_PRESETS.genuine.text);
  const [fileName, setFileName] = useState(SCANNER_DEMO_PRESETS.genuine.fileName);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  const runAnalysis = async (textToAnalyze, targetFileName) => {
    setScanning(true);
    try {
      const result = await analyzeOfferWithOptionalAI({
        rawText: textToAnalyze,
        fileName: targetFileName,
        existingOffers: offers,
        candidateEmail,
        aiConfig
      });
      setScanResult(result);
    } finally {
      setScanning(false);
    }
  };

  const handlePresetClick = async (presetKey) => {
    const preset = SCANNER_DEMO_PRESETS[presetKey];
    if (!preset) return;
    setRawText(preset.text);
    setFileName(preset.fileName);
    await runAnalysis(preset.text, preset.fileName);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      onNotify('File exceeds 5 MB security limit.', 'error');
      return;
    }

    const lowerName = file.name.toLowerCase();
    const validExt = ['.pdf', '.png', '.jpg', '.jpeg', '.txt'].some((ext) =>
      lowerName.endsWith(ext)
    );
    if (!validExt) {
      onNotify('Unsupported file format. Upload PDF, PNG, JPG, or TXT.', 'error');
      return;
    }

    setFileName(file.name);

    try {
      if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
        const text = await file.text();
        setRawText(text);
        onNotify(`Loaded ${file.name} into AI OCR Scanner.`, 'info');
      } else {
        const extracted = await file.text().catch(() => '');
        const printable = extracted.replace(/[^\x20-\x7E\n]/g, ' ').trim();
        if (printable.length > 40 && /company|ctc|role|offer/i.test(printable)) {
          setRawText(printable.slice(0, 8000));
          onNotify(`Extracted readable text from ${file.name}.`, 'info');
        } else {
          onNotify(
            `Attached ${file.name}. Paste or verify extracted text below to run OCR & SHA-256 scan.`,
            'info'
          );
        }
      }
    } catch {
      onNotify('Could not read file locally; paste offer text below.', 'warning');
    }
  };

  const handleRunScan = async (e) => {
    e.preventDefault();
    if (!rawText.trim()) {
      onNotify('Please paste offer text or pick a 1-click sample preset.', 'warning');
      return;
    }
    await runAnalysis(rawText, fileName);
  };

  const handleSubmit = async () => {
    if (!scanResult) return;
    const res = await onSubmitScanned(scanResult);
    if (res?.ok) {
      setScanResult(null);
    }
  };

  return (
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
                onClick={handleSubmit}
                className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Submit Offer to Verification Queue
              </button>
            </div>
          )}
        </div>
      </form>
    </section>
  );
});
