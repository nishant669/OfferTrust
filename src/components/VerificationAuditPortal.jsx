import { memo, useState } from 'react';
import {
  CheckCircle2,
  FileSearch,
  Link2,
  ShieldCheck,
  ShieldX
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatTimestamp, getBadgeClasses, shortHash } from '../utils/formatters';

/**
 * Module 3: Public Verify Lookup (zero PII / zero compensation leakage)
 * and Chained SHA-256 Digital Audit Trail with cryptographic integrity verification.
 */
export const VerificationAuditPortal = memo(function VerificationAuditPortal() {
  const {
    publicVerifyOffer,
    auditTrail,
    chainVerification,
    verifyFullAuditChain
  } = useApp();

  const [lookupInput, setLookupInput] = useState('VO-2026-4102');
  const [lookupResult, setLookupResult] = useState(() => publicVerifyOffer('VO-2026-4102'));

  const handleLookup = (e) => {
    e.preventDefault();
    setLookupResult(publicVerifyOffer(lookupInput));
  };

  return (
    <div className="space-y-6">
      {/* Public Verify Lookup */}
      <section
        aria-label="Public Offer Authenticity Lookup"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <FileSearch className="h-5 w-5 text-forest-700" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Public Cryptographic Offer Verify Lookup
            </h2>
            <p className="text-xs text-slate-500">
              Verify authenticity, issuing organization status, and SHA-256 hash integrity with
              ZERO exposure of candidate PII or salary figures
            </p>
          </div>
        </div>

        <form onSubmit={handleLookup} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="public-verify-input" className="sr-only">
            Enter Unique Offer ID or SHA-256 Hash
          </label>
          <input
            id="public-verify-input"
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="Enter Unique Offer ID (e.g., VO-2026-4102) or 64-char SHA-256 hash"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900"
          />
          <button
            type="submit"
            className="rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
          >
            Verify Authenticity
          </button>
        </form>

        <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
          <span>Try IDs:</span>
          {['VO-2026-4102', 'VO-2026-5218', 'VO-2026-6044'].map((sampleId) => (
            <button
              key={sampleId}
              type="button"
              onClick={() => {
                setLookupInput(sampleId);
                setLookupResult(publicVerifyOffer(sampleId));
              }}
              className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700 hover:bg-slate-200"
            >
              {sampleId}
            </button>
          ))}
        </div>

        {lookupResult && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
            {!lookupResult.found ? (
              <div className="flex items-center gap-2 text-xs font-medium text-rose-700">
                <ShieldX className="h-4 w-4" aria-hidden="true" />
                No offer record found matching &ldquo;{lookupResult.query}&rdquo;.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {lookupResult.offerId}
                    </span>
                    <span className="text-sm font-semibold text-slate-700">
                      · {lookupResult.company}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getBadgeClasses(
                      lookupResult.verificationStatus
                    )}`}
                  >
                    {lookupResult.verificationStatus}
                  </span>
                </div>

                <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">Issuing Organization</dt>
                    <dd className="font-semibold text-slate-900">
                      {lookupResult.organizationVerified ? 'Verified Corporate Issuer' : 'Unverified / Pending'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Hash Integrity</dt>
                    <dd className="font-semibold text-emerald-800">
                      {lookupResult.integrityValid ? 'Valid SHA-256 Digest' : 'Invalid'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Issued Timestamp</dt>
                    <dd className="font-semibold text-slate-900">
                      {formatTimestamp(lookupResult.issuedAt)}
                    </dd>
                  </div>
                  <div className="sm:col-span-3">
                    <dt className="text-slate-500">SHA-256 Document Fingerprint</dt>
                    <dd className="mt-0.5 break-all font-mono text-[11px] text-forest-800">
                      {lookupResult.documentHash}
                    </dd>
                  </div>
                </dl>

                <p className="text-[11px] text-slate-500">
                  Privacy Shield Active: Candidate identity (name, email) and compensation figures
                  are never exposed on Public Verify Lookup.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Chained SHA-256 Digital Audit Trail */}
      <section
        aria-label="Chained SHA-256 Digital Audit Trail"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Link2 className="h-5 w-5 text-forest-700" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Immutable Chained SHA-256 Digital Audit Trail
              </h3>
              <p className="text-xs text-slate-500">
                Every offer issuance, verification, consent toggle, fraud report, and appeal ruling
                is cryptographically linked
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={verifyFullAuditChain}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Verify Chain Integrity
          </button>
        </div>

        {chainVerification && (
          <div
            role="status"
            className={`mt-4 rounded-xl border p-3 text-xs font-medium ${
              chainVerification.valid
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {chainVerification.reason}
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Timestamp</th>
                <th className="px-3 py-2 font-semibold">Actor Role</th>
                <th className="px-3 py-2 font-semibold">Action &amp; Target</th>
                <th className="px-3 py-2 font-semibold">Details</th>
                <th className="py-2 pl-3 font-semibold">Previous → Current SHA-256</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditTrail.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap py-2.5 pr-3 text-slate-600">
                    {formatTimestamp(entry.timestamp)}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold uppercase text-slate-700">
                      {entry.actorRole}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-500">
                      {entry.actorName}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="font-mono font-semibold text-forest-800">{entry.action}</span>
                    <span className="block font-mono text-[11px] text-slate-500">
                      {entry.targetId}
                    </span>
                  </td>
                  <td className="max-w-xs px-3 py-2.5 text-slate-700">{entry.details}</td>
                  <td className="py-2.5 pl-3 font-mono text-[11px] text-slate-600">
                    <span className="block text-slate-400">
                      Prev: {shortHash(entry.previousHash, 6)}
                    </span>
                    <span className="block font-semibold text-emerald-800">
                      Curr: {shortHash(entry.currentHash, 6)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
});
