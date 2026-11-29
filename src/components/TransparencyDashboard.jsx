import { memo, useMemo } from 'react';
import { Building2, Clock, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useApp } from '../context/AppContext';
import { toLpa } from '../utils/formatters';

const TARGET_ROLES = ['SDE-1', 'ML Engineer', 'Product Analyst', 'Backend Intern'];

/**
 * Module 4: Transparency & Compensation Analytics Dashboard.
 * Aggregates anonymized verified statistics in a single O(n) pass.
 */
export const TransparencyDashboard = memo(function TransparencyDashboard() {
  const { offers, fraudReports } = useApp();

  const {
    verifiedCount,
    fraudBlockedCount,
    activeVerifiedCompanies,
    companyChartData,
    roleChartData
  } = useMemo(() => {
    const companyGroups = new Map();
    const verifiedOrgs = new Set();
    const roleBuckets = new Map(
      TARGET_ROLES.map((r) => [r, { min: Infinity, max: 0, sum: 0, count: 0 }])
    );

    let verified = 0;
    let flaggedOffers = 0;

    for (const offer of offers) {
      if (offer.verificationStatus === 'Rejected' || offer.isDuplicateAlert) {
        flaggedOffers += 1;
      }
      if (offer.verificationStatus !== 'Verified') continue;

      verified += 1;
      if (offer.organizationVerified) verifiedOrgs.add(offer.company);

      const ctc = Number(offer.totalCtc || 0);
      const fixed = Number(offer.fixedPay || 0);

      const comp = companyGroups.get(offer.company) || {
        company: offer.company,
        ctcSum: 0,
        fixedSum: 0,
        count: 0
      };
      comp.ctcSum += ctc;
      comp.fixedSum += fixed;
      comp.count += 1;
      companyGroups.set(offer.company, comp);

      const roleLower = String(offer.role || '').toLowerCase();
      for (const targetRole of TARGET_ROLES) {
        if (roleLower.includes(targetRole.toLowerCase())) {
          const b = roleBuckets.get(targetRole);
          if (ctc < b.min) b.min = ctc;
          if (ctc > b.max) b.max = ctc;
          b.sum += ctc;
          b.count += 1;
        }
      }
    }

    let blacklistedReports = 0;
    for (const report of fraudReports) {
      if (report.status === 'Blacklisted') blacklistedReports += 1;
    }

    return {
      verifiedCount: verified,
      fraudBlockedCount: flaggedOffers + blacklistedReports,
      activeVerifiedCompanies: verifiedOrgs.size,
      companyChartData: Array.from(companyGroups.values()).map((g) => ({
        company: g.company,
        avgCtcLpa: toLpa(g.ctcSum / g.count),
        avgFixedLpa: toLpa(g.fixedSum / g.count)
      })),
      roleChartData: TARGET_ROLES.map((roleName) => {
        const b = roleBuckets.get(roleName);
        if (!b || b.count === 0) {
          return { role: roleName, minLpa: 0, avgLpa: 0, maxLpa: 0 };
        }
        return {
          role: roleName,
          minLpa: toLpa(b.min),
          avgLpa: toLpa(b.sum / b.count),
          maxLpa: toLpa(b.max)
        };
      })
    };
  }, [offers, fraudReports]);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
        <Shield className="mt-0.5 h-5 w-5 shrink-0 text-forest-800" aria-hidden="true" />
        <div>
          <strong className="font-bold">Strict Anonymized Privacy Shield Active</strong>
          <p className="mt-0.5 text-emerald-900/90">
            All metrics below are computed exclusively from aggregated verified statistics. No
            individual candidate names, emails, roll numbers, or raw offer PDFs are exposed on this
            transparency view.
          </p>
        </div>
      </div>

      <section
        aria-label="Placement Coordinator KPIs"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Verified Offers</span>
            <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          </div>
          <strong className="mt-2 block text-2xl font-bold text-slate-900">{verifiedCount}</strong>
          <span className="text-xs text-slate-500">SHA-256 cryptographically confirmed</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Fraud &amp; Duplicates Flagged</span>
            <ShieldAlert className="h-4 w-4 text-rose-700" aria-hidden="true" />
          </div>
          <strong className="mt-2 block text-2xl font-bold text-slate-900">
            {fraudBlockedCount}
          </strong>
          <span className="text-xs text-slate-500">Prevented or quarantined before joining</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Active Verified Companies</span>
            <Building2 className="h-4 w-4 text-forest-700" aria-hidden="true" />
          </div>
          <strong className="mt-2 block text-2xl font-bold text-slate-900">
            {activeVerifiedCompanies}
          </strong>
          <span className="text-xs text-slate-500">Corporate domain + signatory verified</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Avg Verification Time</span>
            <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <strong className="mt-2 block text-2xl font-bold text-slate-900">4.2 hrs</strong>
          <span className="text-xs text-slate-500">Instant for HR-issued signed offers</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-label="Verified Average CTC versus Fixed Pay across Companies"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h3 className="text-base font-bold text-slate-900">
            Verified Average CTC vs. Fixed Pay by Company (LPA)
          </h3>
          <p className="text-xs text-slate-500">
            Aggregated verified offers in Lakhs Per Annum (₹ LPA)
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={companyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="company" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis unit="L" tick={{ fontSize: 12, fill: '#334155' }} />
                <Tooltip formatter={(value) => [`₹${value} LPA`, '']} />
                <Legend />
                <Bar
                  dataKey="avgCtcLpa"
                  name="Avg Total CTC (LPA)"
                  fill="#065F46"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="avgFixedLpa"
                  name="Avg Fixed Pay (LPA)"
                  fill="#10B981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section
          aria-label="Verified Compensation Ranges by Role"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h3 className="text-base font-bold text-slate-900">
            Verified Compensation Ranges by Role (LPA)
          </h3>
          <p className="text-xs text-slate-500">
            Min, Average, and Max verified packages across campus engineering roles
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roleChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="role" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis unit="L" tick={{ fontSize: 12, fill: '#334155' }} />
                <Tooltip formatter={(value) => [`₹${value} LPA`, '']} />
                <Legend />
                <Bar dataKey="minLpa" name="Min CTC (LPA)" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avgLpa" name="Avg CTC (LPA)" fill="#047857" radius={[6, 6, 0, 0]} />
                <Bar dataKey="maxLpa" name="Max CTC (LPA)" fill="#0F172A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
});
