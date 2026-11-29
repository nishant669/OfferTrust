import { memo } from 'react';
import {
  BarChart3,
  Building2,
  FileSearch,
  GraduationCap,
  ShieldAlert,
  ShieldCheck,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const NAV_MODULES = [
  {
    id: 'candidate',
    label: 'Candidate Portal',
    description: 'AI scanner, offers & consent',
    icon: GraduationCap,
    badgeKey: 'candidate'
  },
  {
    id: 'hr',
    label: 'HR & Company Portal',
    description: 'Issue, verify & consent check',
    icon: Building2,
    badgeKey: 'pending'
  },
  {
    id: 'verify',
    label: 'Verify & Audit Trail',
    description: 'Public lookup & SHA-256 chain',
    icon: FileSearch,
    badgeKey: null
  },
  {
    id: 'analytics',
    label: 'Transparency Analytics',
    description: 'Benchmarks & placement KPIs',
    icon: BarChart3,
    badgeKey: null
  },
  {
    id: 'blacklist',
    label: 'Blacklist & Fraud',
    description: 'Investigations & appeals',
    icon: ShieldAlert,
    badgeKey: 'investigations'
  }
];

/**
 * Collapsible left-sidebar navigation with semantic landmarks and WCAG AA contrast.
 */
export const Sidebar = memo(function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile
}) {
  const { currentUser, pendingVerificationQueue, fraudReports, blacklist } = useApp();

  const openInvestigations =
    fraudReports.filter((r) => r.status === 'Under Investigation').length +
    blacklist.filter((b) => b.appealStatus === 'Appeal Submitted').length;

  const getBadgeCount = (badgeKey) => {
    if (badgeKey === 'pending') return pendingVerificationQueue.length;
    if (badgeKey === 'investigations') return openInvestigations;
    return 0;
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="VeriOffer workspace sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-forest-950 text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-emerald-900/70 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">VeriOffer</span>
              <span className="block text-xs text-emerald-300/90">
                Cryptographic Offer Trust
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-900/60 lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300/70">
            Platform Modules
          </p>
          {NAV_MODULES.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const count = getBadgeCount(item.badgeKey);

            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left transition-colors ${
                  isActive
                    ? 'bg-emerald-800/80 text-white shadow-sm ring-1 ring-emerald-500/40'
                    : 'text-emerald-100/80 hover:bg-emerald-900/50 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      isActive ? 'text-emerald-300' : 'text-emerald-400/80'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-sm font-semibold">{item.label}</span>
                    <span className="block text-xs text-emerald-200/70">{item.description}</span>
                  </span>
                </span>

                {count > 0 && (
                  <span className="ml-2 inline-flex min-w-[1.35rem] items-center justify-center rounded-full bg-amber-400/20 px-1.5 py-0.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/40">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-emerald-900/70 p-4">
          <div className="rounded-xl bg-emerald-900/40 p-3.5 ring-1 ring-emerald-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-emerald-300">Active Persona</span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                {currentUser?.roleLabel}
              </span>
            </div>
            <p className="mt-1.5 truncate text-sm font-semibold text-white">
              {currentUser?.name}
            </p>
            <p className="truncate text-xs text-emerald-200/80">{currentUser?.email}</p>
          </div>
        </div>
      </aside>
    </>
  );
});
