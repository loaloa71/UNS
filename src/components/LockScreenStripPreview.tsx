import { useEffect, useState } from 'react';
import { MoonStar } from 'lucide-react';
import { CitySchedule, DstMode } from '../types';
import { getHijriDateLabel, getNextPrayerInfo } from '../data/islamicData';
import { getDstHourShift, shiftTime24 } from '../data/i18n';

interface LockScreenStripPreviewProps {
  enabled: boolean;
  city: CitySchedule;
  dstMode: DstMode;
}

const WALLPAPER_URL = '/src/assets/images/prayer_emerald_bg_1798642497341.jpg';

function formatConciseRemaining(remainingText: string): string {
  const parts = remainingText.split(':').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return remainingText;
  }
  const [hh, mm] = parts;
  if (hh > 0 && mm > 0) return `بعد ${hh} س ${mm} د`;
  if (hh > 0) return `بعد ${hh} س`;
  if (mm > 0) return `بعد ${mm} د`;
  return 'خلال أقل من دقيقة';
}

function getShortGregorianDate(now: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'short',
    }).format(now);
  } catch {
    return `${now.getDate()}/${now.getMonth() + 1}`;
  }
}

export function LockScreenStripPreview({
  enabled,
  city,
  dstMode,
}: LockScreenStripPreviewProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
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
  const remainingShort = formatConciseRemaining(info.remainingText);
  const hijriRaw = getHijriDateLabel(now).replace(/\s*هـ$/, '').trim();
  const gregorianShort = getShortGregorianDate(now);
  const clockText = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[#0a2f24] px-3.5 pb-4 pt-4 text-white shadow-[0_10px_24px_-12px_rgba(10,47,36,0.45)]">
      <img
        src={WALLPAPER_URL}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#061e17]/82 via-[#0c3c2e]/62 to-[#062018]/88"
      />

      {/* Mock Phone Status Indicator */}
      <div className="relative flex items-center justify-center">
        <span
          aria-hidden="true"
          className="h-1.5 w-14 rounded-full bg-white/25"
        />
      </div>

      {/* Phone Lock Screen Clock */}
      <div className="relative mt-2.5 text-center">
        <p className="font-sans text-[40px] font-bold leading-none tracking-tight text-white/95 tabular-nums drop-shadow">
          {clockText}
        </p>
      </div>

      {/* Single-Line Lock Screen Notification Strip */}
      <div className="relative mt-2.5 flex justify-center">
        {enabled ? (
          <div className="flex max-w-full items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[10px] font-medium text-white backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            <MoonStar
              className="h-3 w-3 shrink-0 text-[#f3dc9a]"
              aria-hidden="true"
            />
            <span className="truncate whitespace-nowrap tabular-nums">
              <strong className="font-bold text-[#f3dc9a]">
                {info.nextPrayerLabel}
              </strong>{' '}
              {remainingShort}
              <span className="mx-1 opacity-55">•</span>
              <span>{hijriRaw} هـ</span>
              <span className="mx-1 opacity-55">•</span>
              <span className="text-white/85">{gregorianShort}</span>
            </span>
          </div>
        ) : (
          <div className="rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[10px] text-white/65 backdrop-blur-sm">
            شريط شاشة القفل مُعطَّل حالياً
          </div>
        )}
      </div>

      {/* Subtle Bottom Indicator */}
      <div className="relative mt-4 flex justify-center">
        <span
          aria-hidden="true"
          className="h-1 w-20 rounded-full bg-white/35"
        />
      </div>
    </div>
  );
}
