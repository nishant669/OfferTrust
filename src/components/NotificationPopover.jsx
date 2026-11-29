import { memo } from 'react';
import { CheckCheck } from 'lucide-react';
import { formatTimestamp } from '../utils/formatters';

/**
 * Memoized Notification Center popover displaying role-filtered verification,
 * consent, and governance alerts.
 */
export const NotificationPopover = memo(function NotificationPopover({
  roleLabel,
  notifications,
  onMarkRead,
  onMarkAllRead
}) {
  return (
    <div
      role="region"
      aria-label="Notification Center"
      className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:w-96"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Notification Center</h2>
          <p className="text-xs text-slate-500">Alerts for {roleLabel}</p>
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-forest-700 hover:bg-emerald-50"
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Mark all read
        </button>
      </div>

      <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
        {notifications.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No notifications for this role yet.
          </p>
        ) : (
          notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onMarkRead(n.id)}
              className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                n.read
                  ? 'border-slate-100 bg-slate-50/70 text-slate-600'
                  : 'border-emerald-200 bg-emerald-50/50 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">{n.title}</span>
                {!n.read && (
                  <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600">{n.message}</p>
              <span className="mt-1 block text-[10px] text-slate-400">
                {formatTimestamp(n.timestamp)}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
});
