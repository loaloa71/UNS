import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
} from 'lucide-react';
import { PrayerKey } from '../types';

const STORAGE_KEY = 'uns_prayer_tracker_v1';

const PRAYERS_META: Array<{ key: PrayerKey; label: string }> = [
  { key: 'fajr', label: 'الفجر' },
  { key: 'dhuhr', label: 'الظهر' },
  { key: 'asr', label: 'العصر' },
  { key: 'maghrib', label: 'المغرب' },
  { key: 'isha', label: 'العشاء' },
];

type DayRecord = Partial<Record<PrayerKey, boolean>>;
type TrackerHistory = Record<string, DayRecord>;

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readHistory(): TrackerHistory {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as TrackerHistory;
  } catch {
    return {};
  }
}

export function PrayerTrackerCard({
  onNotify,
}: {
  onNotify?: (msg: string) => void;
}) {
  const [history, setHistory] = useState<TrackerHistory>(() => readHistory());
  const [dayOffset, setDayOffset] = useState(0); // 0 = today, -1 = yesterday, etc.
  const [showMissed, setShowMissed] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore quota errors
    }
  }, [history]);

  const selectedDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return d;
  }, [dayOffset]);

  const selectedKey = toDateKey(selectedDate);
  const dayState: DayRecord = history[selectedKey] ?? {};
  const todayDoneCount = PRAYERS_META.filter((p) => dayState[p.key]).length;

  const togglePrayer = (dateKey: string, prayerKey: PrayerKey) => {
    setHistory((prev) => {
      const current = prev[dateKey] ?? {};
      const nextVal = !current[prayerKey];
      const updated = { ...prev, [dateKey]: { ...current, [prayerKey]: nextVal } };
      if (nextVal) {
        const doneCount = PRAYERS_META.filter((p) => updated[dateKey][p.key]).length;
        if (doneCount === 5) {
          onNotify?.('ما شاء الله! أتممت الصلوات الخمس كاملة لهذا اليوم');
        }
      }
      return updated;
    });
  };

  // Weekly & Monthly commitment percentages + Missed prayers over last 7 days
  const stats = useMemo(() => {
    const calcWindow = (days: number) => {
      let done = 0;
      const total = days * 5;
      const missed: Array<{ dateKey: string; label: string; prayerKey: PrayerKey; prayerLabel: string }> = [];

      for (let i = 0; i < days; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = toDateKey(d);
        const rec = history[key] ?? {};
        const dayLabel =
          i === 0
            ? 'اليوم'
            : i === 1
              ? 'أمس'
              : d.toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short' });

        for (const p of PRAYERS_META) {
          if (rec[p.key]) {
            done += 1;
          } else if (days === 7 && i > 0) {
            missed.push({
              dateKey: key,
              label: dayLabel,
              prayerKey: p.key,
              prayerLabel: p.label,
            });
          }
        }
      }
      return { done, total, pct: Math.round((done / total) * 100), missed };
    };

    const week = calcWindow(7);
    const month = calcWindow(30);
    return { week, month };
  }, [history]);

  const encouragement =
    todayDoneCount === 5
      ? 'بوركت خطاك! حافظت على صلواتك الخمس اليوم.'
      : stats.week.pct >= 80
        ? 'التزامك الأسبوعي رائع، استمر على هذا الثبات!'
        : 'كل صلاة تُحافظ عليها خطوة مباركة نحو السكينة.';

  const dateLabel =
    dayOffset === 0
      ? 'اليوم'
      : dayOffset === -1
        ? 'أمس'
        : selectedDate.toLocaleDateString('ar-EG', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
          });

  return (
    <section
      aria-label="تتبع الصلوات اليومية والإحصائيات"
      className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0d4f3c]">
            <CheckCircle2 className="h-4.5 w-4.5 text-[#146c53]" aria-hidden="true" />
            <span>متابعة الصلوات اليومية</span>
          </h3>
          <p className="mt-0.5 text-[11px] text-[#5e736b]">{encouragement}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#faf4e4] px-2.5 py-1 text-xs font-bold tabular-nums text-[#7c5c12]">
          <Flame className="h-3.5 w-3.5 text-[#c49a3a]" aria-hidden="true" />
          <span>{todayDoneCount}/5</span>
        </span>
      </div>

      {/* Day Switcher */}
      <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#f3f8f6] px-2 py-1.5">
        <button
          type="button"
          onClick={() => setDayOffset((d) => Math.max(-29, d - 1))}
          aria-label="اليوم السابق"
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#0d4f3c] shadow-sm"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="flex items-center gap-1.5 text-xs font-bold text-[#0d4f3c]">
          <Calendar className="h-3.5 w-3.5 text-[#c49a3a]" aria-hidden="true" />
          <span>{dateLabel}</span>
        </span>
        <button
          type="button"
          disabled={dayOffset === 0}
          onClick={() => setDayOffset((d) => Math.min(0, d + 1))}
          aria-label="اليوم التالي"
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#0d4f3c] shadow-sm disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* 5 Daily Prayers Toggle Grid */}
      <div className="mt-3 grid grid-cols-5 gap-1.5">
        {PRAYERS_META.map((p) => {
          const done = Boolean(dayState[p.key]);
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => togglePrayer(selectedKey, p.key)}
              aria-pressed={done}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 py-2 text-center transition-all ${
                done
                  ? 'bg-[#0d4f3c] text-white shadow-sm'
                  : 'bg-[#f6faf8] text-[#283c35] ring-1 ring-[#e2ebe7] hover:bg-[#eaf4ef]'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full ${
                  done ? 'bg-[#e4c678] text-[#0d4f3c]' : 'border border-[#bdd0c8]'
                }`}
              >
                {done && <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
              </span>
              <span className="text-[11px] font-bold leading-none">{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* Weekly & Monthly Stats Bars */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-[#f5faf7] p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#455c54]">الأسبوعي (٧ أيام)</span>
            <span className="font-bold tabular-nums text-[#0d4f3c]">
              {stats.week.pct}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#dce9e3]">
            <div
              className="h-full rounded-full bg-[#146c53] transition-all"
              style={{ width: `${stats.week.pct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#fbf8f1] p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#5b4d2c]">الشهري (٣٠ يوماً)</span>
            <span className="font-bold tabular-nums text-[#7c5c12]">
              {stats.month.pct}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#ece2c6]">
            <div
              className="h-full rounded-full bg-[#c49a3a] transition-all"
              style={{ width: `${stats.month.pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Missed Prayers Accordion (for Qada / making up missed prayers) */}
      {stats.week.missed.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowMissed((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl bg-[#fff8f6] px-3 py-2 text-[11px] font-bold text-[#9a2e22] ring-1 ring-[#f3d1cc]"
          >
            <span className="flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                صلوات فائتة خلال آخر ٦ أيام ({stats.week.missed.length}) — للقضاء
              </span>
            </span>
            <span>{showMissed ? 'إخفاء' : 'عرض'}</span>
          </button>

          {showMissed && (
            <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto mobile-scroll">
              {stats.week.missed.slice(0, 12).map((item) => (
                <div
                  key={`${item.dateKey}-${item.prayerKey}`}
                  className="flex items-center justify-between rounded-xl bg-[#fdfaf9] px-3 py-2 text-[11px] ring-1 ring-[#f0dfd9]"
                >
                  <span className="font-medium text-[#3b2926]">
                    {item.prayerLabel} · {item.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      togglePrayer(item.dateKey, item.prayerKey);
                      onNotify?.(`تقبّل الله قضاء ${item.prayerLabel}`);
                    }}
                    className="rounded-lg bg-[#0d4f3c] px-2.5 py-1 text-[10px] font-bold text-white"
                  >
                    تم القضاء
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {stats.week.missed.length === 0 && (
        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#146c53]">
          <Sparkles className="h-3.5 w-3.5 text-[#c49a3a]" aria-hidden="true" />
          <span>لا توجد صلوات فائتة مسجّلة في آخر أسبوع، بارك الله فيك.</span>
        </p>
      )}
    </section>
  );
}
