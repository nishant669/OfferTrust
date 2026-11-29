import { memo } from 'react';
import { Scale } from 'lucide-react';
import { formatINR, getBadgeClasses } from '../utils/formatters';

/**
 * Memoized Side-by-Side Offer Comparison Calculator table.
 */
export const OfferComparison = memo(function OfferComparison({ comparedOffers }) {
  return (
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
  );
});
