import { useEffect, useState } from 'react';
import { Bell, Compass, ListChecks, Sparkles } from 'lucide-react';
import { CitySchedule, DstMode } from '../types';
import { getNextPrayerInfo } from '../data/islamicData';
import { getDstHourShift, shiftTime24 } from '../data/i18n';

interface InteractiveNotificationPreviewProps {
  userName: string;
  city: CitySchedule;
  dstMode: DstMode;
  onGoAwrad: () => void;
  onGoAdhkar: () => void;
  onGoQibla: () => void;
}

export function InteractiveNotificationPreview({
  userName,
  city,
  dstMode,
  onGoAwrad,
  onGoAdhkar,
  onGoQibla,
}: InteractiveNotificationPreviewProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hourShift = getDstHourShift(dstMode, now);
  const adjustedCity: CitySchedule = {
    ...city,
    prayers: city.prayers.map((p) => ({
      ...p,
      time24: shiftTime24(p.time24, hourShift),
    })),
  };
  const info = getNextPrayerInfo(adjustedCity, now);
  const isEvening = now.getHours() >= 15 || now.getHours() < 4;
  const cleanName = userName.trim();
  const warmGreeting = cleanName
    ? `يا ${cleanName}، ${isEvening ? 'مساؤك' : 'صباحك'} بركة بذكر الله`
    : `${isEvening ? 'مساؤك' : 'صباحك'} بركة بذكر الله`;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#d6e4dd] bg-[#0f3f31] p-3.5 text-white shadow-[0_10px_26px_-12px_rgba(13,79,60,0.45)]">
      {/* Notification Top Header */}
      <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#cfe5dc]">
        <div className="flex items-center gap-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#e4c678]/20 text-[#f3dc9a]">
            <Bell className="h-3 w-3" aria-hidden="true" />
          </span>
          <span className="font-bold text-white">[ أُنْـس | UNS]</span>
          <span className="opacity-60">· الآن</span>
        </div>
        <span className="text-[10px] text-[#f3dc9a]/85">{city.name}</span>
      </div>

      {/* Personalized Warm Greeting */}
      <p className="mt-2.5 text-xs font-semibold text-[#f3dc9a]">
        {warmGreeting}
      </p>

      {/* Next Prayer & Live Countdown */}
      <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
        <div className="min-w-0">
          <p className="text-[10px] text-white/75">الصلاة القادمة</p>
          <p className="truncate text-sm font-bold text-white">
            {info.nextPrayerLabel}{' '}
            <span className="text-xs font-medium text-[#f3dc9a] tabular-nums">
              · {info.nextTimeFormatted}
            </span>
          </p>
        </div>

        <div className="shrink-0 text-left">
          <p className="text-[10px] text-white/75">المتبقي</p>
          <p
            dir="ltr"
            className="text-sm font-bold tracking-wider text-white tabular-nums"
          >
            {info.remainingText}
          </p>
        </div>
      </div>

      {/* 3 Quick Shortcut Buttons */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={onGoAwrad}
          className="flex min-h-[34px] items-center justify-center gap-1 rounded-xl bg-white/14 px-1.5 text-[10.5px] font-semibold text-white transition-colors hover:bg-white/24 whitespace-nowrap"
        >
          <ListChecks className="h-3.5 w-3.5 shrink-0 text-[#f3dc9a]" aria-hidden="true" />
          <span>متعقب الأوراد</span>
        </button>

        <button
          type="button"
          onClick={onGoAdhkar}
          className="flex min-h-[34px] items-center justify-center gap-1 rounded-xl bg-white/14 px-1.5 text-[10.5px] font-semibold text-white transition-colors hover:bg-white/24 whitespace-nowrap"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#f3dc9a]" aria-hidden="true" />
          <span>الأذكار</span>
        </button>

        <button
          type="button"
          onClick={onGoQibla}
          className="flex min-h-[34px] items-center justify-center gap-1 rounded-xl bg-[#d4ab48] px-1.5 text-[10.5px] font-bold text-[#093226] transition-colors hover:bg-[#e1b857] whitespace-nowrap"
        >
          <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>القبلة</span>
        </button>
      </div>
    </div>
  );
}
