import { useState } from 'react';
import { RotateCcw, Smartphone, Sparkles } from 'lucide-react';
import { TasbihPhrase } from '../types';

interface WidgetPreviewSectionProps {
  phrases: TasbihPhrase[];
  selectedPhraseId: string;
  onSelectPhrase: (id: string) => void;
  count: number;
  target: number;
  totalLifetime: number;
  awradDoneCount: number;
  awradTotalCount: number;
  nextWirdText: string;
  onIncrement: () => void;
  onReset: () => void;
}

const WALLPAPER_URL = '/src/assets/images/prayer_emerald_bg_1798642497341.jpg';

export function WidgetPreviewSection({
  phrases,
  selectedPhraseId,
  onSelectPhrase,
  count,
  target,
  totalLifetime,
  awradDoneCount,
  awradTotalCount,
  nextWirdText,
  onIncrement,
  onReset,
}: WidgetPreviewSectionProps) {
  const [styleMode, setStyleMode] = useState<'lockscreen' | 'homescreen'>(
    'lockscreen'
  );
  const [pulse, setPulse] = useState(false);

  const selectedPhrase =
    phrases.find((p) => p.id === selectedPhraseId) ?? phrases[0];

  const safeTarget = Math.max(1, target);
  const displayInRound = count % safeTarget;
  const completedRounds = Math.floor(totalLifetime / safeTarget);
  const progress =
    count > 0 && displayInRound === 0 ? 1 : displayInRound / safeTarget;

  const size = 98;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const now = new Date();
  const timeText = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const hijriText = (() => {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(now);
    } catch {
      return 'ذكرٌ يطمئنُّ به القلب';
    }
  })();

  const handleTap = () => {
    onIncrement();
    setPulse(true);
    window.setTimeout(() => setPulse(false), 160);
  };

  const awradPercent =
    awradTotalCount > 0
      ? Math.round((awradDoneCount / awradTotalCount) * 100)
      : 0;

  return (
    <div className="space-y-3">
      {/* Mode Switcher: Lock Screen vs Home Screen */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#edf3f0] p-1">
        <button
          type="button"
          onClick={() => setStyleMode('lockscreen')}
          className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
            styleMode === 'lockscreen'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>شاشة القفل</span>
        </button>
        <button
          type="button"
          onClick={() => setStyleMode('homescreen')}
          className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
            styleMode === 'homescreen'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>الشاشة الرئيسية</span>
        </button>
      </div>

      {/* Realistic Translucent Phone Backdrop Preview */}
      <div className="relative overflow-hidden rounded-[26px] bg-[#0a382b] p-4 text-white shadow-[0_14px_30px_-14px_rgba(13,79,60,0.45)]">
        <img
          src={WALLPAPER_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-65"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            styleMode === 'lockscreen'
              ? 'bg-gradient-to-b from-[#061f18]/75 via-[#0d4535]/60 to-[#062119]/82'
              : 'bg-gradient-to-br from-[#0e4e3c]/58 via-[#12624c]/50 to-[#082d22]/78'
          }`}
        />

        {/* Mockup Lock Screen Clock Header */}
        <div className="relative pb-3 text-center">
          <p className="text-[11px] font-medium text-white/80">{hijriText}</p>
          <p className="mt-0.5 font-sans text-3xl font-bold tracking-tight text-white/95 tabular-nums">
            {timeText}
          </p>
        </div>

        {/* Translucent Glass Tasbih Widget */}
        <div
          className={`relative rounded-[22px] p-3.5 backdrop-blur-md transition-all ${
            styleMode === 'lockscreen'
              ? 'border border-white/25 bg-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
              : 'border border-white/30 bg-[#e8f7f1]/18 shadow-[0_10px_26px_-10px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.28)]'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Right side (RTL): Dhikr text, rounds, daily wird */}
            <div className="min-w-0 flex-1 space-y-2 text-right">
              <div>
                <p className="text-[10px] font-medium text-[#f3dc9a]/90">
                  ويدجت [ أُنْـس | UNS] · اضغط للتسبيح
                </p>
                <p
                  dir="rtl"
                  className="mt-0.5 font-quran text-[20px] leading-snug text-white"
                >
                  {selectedPhrase.text}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-white/85 tabular-nums">
                <span>
                  الأشواط:{' '}
                  <strong className="text-[#f3dc9a]">{completedRounds}</strong>
                </span>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span>
                  الهدف: <strong className="text-white">{safeTarget}</strong>
                </span>
              </div>

              {/* Daily Wird Requirement inside Widget */}
              <div className="rounded-xl bg-black/18 px-2.5 py-2">
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="truncate font-semibold text-white/90">
                    الورد اليومي: {nextWirdText}
                  </span>
                  <span className="shrink-0 font-bold text-[#f3dc9a] tabular-nums">
                    {awradDoneCount}/{awradTotalCount}
                  </span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/18">
                  <div
                    className="h-full rounded-full bg-[#e4c678] transition-all duration-300"
                    style={{ width: `${awradPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Left side (RTL): Interactive Radial Touch Counter */}
            <div className="flex shrink-0 flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={handleTap}
                aria-label="اضغط للتسبيح داخل الويدجت"
                className={`relative flex h-[98px] w-[98px] items-center justify-center rounded-full bg-white/10 transition-transform active:scale-95 ${
                  pulse ? 'scale-[0.95]' : 'scale-100'
                }`}
              >
                <svg
                  width={size}
                  height={size}
                  viewBox={`0 0 ${size} ${size}`}
                  className="-rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth={stroke}
                  />
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="#f3dc9a"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-200"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold leading-none text-white tabular-nums">
                    {count > 0 && displayInRound === 0
                      ? safeTarget
                      : displayInRound}
                  </span>
                  <span className="mt-1 text-[10px] text-white/75 tabular-nums">
                    / {safeTarget}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={onReset}
                aria-label="تصفير العدّاد"
                className="flex items-center gap-1 rounded-lg bg-white/12 px-2 py-0.5 text-[10px] font-medium text-white/80 hover:bg-white/22 hover:text-white"
              >
                <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                <span>تصفير</span>
              </button>
            </div>
          </div>
        </div>

        {/* Subtle Home Indicator Mockup */}
        <div className="relative mt-3.5 flex justify-center">
          <span
            aria-hidden="true"
            className="h-1 w-24 rounded-full bg-white/40"
          />
        </div>
      </div>

      {/* Quick Dhikr Selector for Widget Preview */}
      <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
        {phrases.map((phrase) => {
          const active = phrase.id === selectedPhraseId;
          return (
            <button
              key={phrase.id}
              type="button"
              onClick={() => onSelectPhrase(phrase.id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#146c53] text-white'
                  : 'bg-[#f1f6f4] text-[#415950] hover:bg-[#e1ece7]'
              }`}
            >
              {phrase.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
