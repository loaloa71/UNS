import { Bell, X } from 'lucide-react';
import { MotivationalNotification, TabId } from '../types';

interface NotificationBannerProps {
  notification: MotivationalNotification | null;
  onDismiss: () => void;
  onAction: (tab?: TabId, notifId?: string) => void;
}

export function NotificationBanner({
  notification,
  onDismiss,
  onAction,
}: NotificationBannerProps) {
  if (!notification) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className="animate-sheet-up absolute inset-x-3 top-3 z-50 rounded-2xl border border-[#dce8e2] bg-white/98 p-3.5 shadow-[0_14px_34px_-10px_rgba(13,79,60,0.28)] backdrop-blur-md"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0d4f3c] text-[#f2dfaa]">
          <Bell className="h-4.5 w-4.5" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-bold text-[#0d4f3c]">
              {notification.title}
            </p>
            <span className="shrink-0 text-[10px] text-[#788c84]">
              {notification.timeLabel}
            </span>
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#394f47]">
            {notification.body}
          </p>

          <div className="mt-2.5 flex items-center gap-2">
            {notification.actionLabel && (
              <button
                type="button"
                onClick={() => onAction(notification.targetTab, notification.id)}
                className="min-h-[30px] rounded-lg bg-[#e9f3ef] px-3 text-[11px] font-semibold text-[#0d4f3c] transition-colors hover:bg-[#d7ebe3]"
              >
                {notification.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[30px] rounded-lg px-2 text-[11px] font-medium text-[#6a7f77] hover:bg-[#f2f6f4]"
            >
              إخفاء
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="إغلاق الإشعار"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#788c84] hover:bg-[#f2f6f4]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
