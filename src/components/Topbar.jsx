import { memo, useEffect, useRef, useState } from 'react';
import { Bell, Cpu, Flag, LogIn, Menu, RotateCcw, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NotificationPopover } from './NotificationPopover';

const ROLE_SWITCH_ITEMS = [
  { key: 'candidate', label: 'Candidate', portalTab: 'candidate' },
  { key: 'hr', label: 'HR / Company', portalTab: 'hr' },
  { key: 'admin', label: 'Placement Admin', portalTab: 'blacklist' }
];

/**
 * Memoized top application bar featuring 1-Click Role Switcher, Sign In/Register modal trigger,
 * AI Settings, Report Fraud, Reset Demo Data, and accessible Notification Center.
 */
export const Topbar = memo(function Topbar({
  onToggleMobileMenu,
  onSelectTab,
  onOpenAuth,
  onOpenAISettings,
  onOpenReportFraud
}) {
  const {
    currentUser,
    switchRole,
    resetDemoData,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    aiConfig
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    const handleOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest-700">
                VeriOffer Cryptographic Registry
              </span>
              <span className="hidden items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 sm:inline-flex">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                SHA-256 Active
              </span>
            </div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              Transparent Recruitment &amp; Offer Verification
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="1-Click Role Switcher"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1"
          >
            {ROLE_SWITCH_ITEMS.map((item) => {
              const active = currentUser?.role === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    switchRole(item.key);
                    onSelectTab(item.portalTab);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-forest-900 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenReportFraud}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            Report Fraud
          </button>

          <button
            type="button"
            onClick={onOpenAISettings}
            aria-label="Open AI Settings"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Cpu className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            <span>{aiConfig?.apiKey ? 'AI Live' : 'AI Settings'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogIn className="h-3.5 w-3.5 text-forest-700" aria-hidden="true" />
            Sign In / Register
          </button>

          <button
            type="button"
            onClick={resetDemoData}
            aria-label="Reset Demo Data"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset Demo Data</span>
          </button>

          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              className="relative inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <NotificationPopover
                roleLabel={currentUser?.roleLabel}
                notifications={notifications}
                onMarkRead={markNotificationRead}
                onMarkAllRead={markAllNotificationsRead}
              />
            )}
          </div>
        </div>
      </div>
    </header>
  );
});
