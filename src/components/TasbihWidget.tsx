import { useState } from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { TasbihPhrase } from '../types';
import { playBeadClick } from '../utils/audio';

interface TasbihWidgetProps {
  phrases: TasbihPhrase[];
  selectedPhraseId: string;
  onSelectPhrase: (id: string) => void;
  count: number;
  target: number;
  totalLifetime: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onIncrement: () => void;
  onReset: () => void;
  onSelectTarget: (target: number) => void;
  compact?: boolean;
}

const TARGET_OPTIONS = [33, 99, 100];

export function TasbihWidget({
  phrases,
  selectedPhraseId,
  onSelectPhrase,
  count,
  target,
  totalLifetime,
  soundEnabled,
  onToggleSound,
  onIncrement,
  onReset,
  onSelectTarget,
  compact = false,
}: TasbihWidgetProps) {
  const [rippleKey, setRippleKey] = useState(0);
  const [popping, setPopping] = useState(false);

  const phrase =
    phrases.find((p) => p.id === selectedPhraseId) ?? phrases[0];

  const radius = compact ? 74 : 96;
  const strokeWidth = compact ? 8 : 10;
  const svgSize = (radius + strokeWidth + 6) * 2;
  const center = svgSize / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, count / Math.max(1, target));
  const strokeOffset = circumference * (1 - progress);
  const completedRound = count >= target && count > 0;

  const handleTap = () => {
    const nextCount = count + 1;
    const isMilestone = nextCount === target || nextCount % 33 === 0;
    if (soundEnabled) {
      playBeadClick(isMilestone);
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(isMilestone ? [18, 30, 18] : 12);
      } catch {
        // Ignore vibrate failures
      }
    }
    setRippleKey((k) => k + 1);
    setPopping(true);
    window.setTimeout(() => setPopping(false), 160);
    onIncrement();
  };

  return (
    <section
      aria-label="السبحة الإلكترونية"
      className={`rounded-3xl bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)] ${
        compact ? 'p-5' : 'p-6'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className={`${compact ? 'text-lg' : 'text-xl'} font-bold text-[#172621]`}>
            السبحة الإلكترونية
          </h2>
          <p className="mt-0.5 text-xs text-[#566b63] tabular-nums">
            إجمالي تسبيحاتك · {totalLifetime}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'كتم صوت التسبيح' : 'تفعيل صوت التسبيح'}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
              soundEnabled
                ? 'bg-[#e9f3ef] text-[#146c53]'
                : 'bg-[#f3f7f5] text-[#6d827a] hover:bg-[#e7efeb]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4.5 w-4.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={count === 0}
            aria-label="تصفير العداد"
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[#f3f7f5] px-3 text-xs font-semibold text-[#3f574f] transition-colors hover:bg-[#e6eeea] disabled:opacity-45 disabled:hover:bg-[#f3f7f5] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تصفير</span>
          </button>
        </div>
      </div>

      {/* Phrase Selector */}
      <div className="mt-4 flex gap-1.5 overflow-x-auto mobile-scroll pb-1">
        {phrases.map((item) => {
          const active = item.id === phrase.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPhrase(item.id)}
              className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#146c53] text-white'
                  : 'bg-[#f2f6f4] text-[#415950] hover:bg-[#e4ece8]'
              }`}
            >
              {item.text}
            </button>
          );
        })}
      </div>

      {/* Central Large Tactile Counter Circle */}
      <div className="mt-5 flex flex-col items-center">
        <div className="relative flex items-center justify-center">
          {/* Animated tap ripple */}
          {rippleKey > 0 && (
            <span
              key={rippleKey}
              aria-hidden="true"
              className="animate-ripple-ring pointer-events-none absolute rounded-full border-2 border-[#c49a3a]/60"
              style={{ width: svgSize - 16, height: svgSize - 16 }}
            />
          )}

          {/* Circular Progress SVG */}
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#e7efeb"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={completedRound ? '#c49a3a' : '#146c53'}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              className="transition-[stroke-dashoffset,stroke] duration-200"
            />
          </svg>

          {/* Interactive Tap Circle */}
          <button
            type="button"
            onClick={handleTap}
            aria-label={`تسبيح ${phrase.text}، العدد الحالي ${count}`}
            className={`absolute flex flex-col items-center justify-center rounded-full bg-gradient-to-b transition-all duration-150 select-none ${
              completedRound
                ? 'from-[#fffdf7] to-[#f8eed2] text-[#0d4f3c] shadow-[0_12px_28px_-10px_rgba(196,154,58,0.42)]'
                : 'from-[#f9fcfa] to-[#e9f3ef] text-[#0d4f3c] shadow-[0_12px_28px_-10px_rgba(13,79,60,0.28)]'
            } ${popping ? 'scale-[0.95]' : 'hover:scale-[1.015]'}`}
            style={{
              width: radius * 2 - strokeWidth - 14,
              height: radius * 2 - strokeWidth - 14,
            }}
          >
            <span
              className={`font-quran font-bold leading-snug text-[#146c53] ${
                compact ? 'text-base px-2' : 'text-xl px-3'
              }`}
            >
              {phrase.text}
            </span>
            <span
              className={`mt-1 font-bold text-[#172621] tabular-nums ${
                compact ? 'text-3xl' : 'text-5xl'
              }`}
            >
              {count}
            </span>
            <span className="mt-1 text-[11px] font-medium text-[#566b63] tabular-nums">
              {completedRound ? 'أتممت الدورة · اضغط للمتابعة' : `من ${target}`}
            </span>
          </button>
        </div>

        {/* Target Switcher */}
        <div className="mt-5 flex items-center gap-1.5 rounded-xl bg-[#f2f6f4] p-1">
          {TARGET_OPTIONS.map((opt) => {
            const active = target === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onSelectTarget(opt)}
                className={`min-h-[34px] rounded-lg px-4 text-xs font-semibold tabular-nums transition-colors ${
                  active
                    ? 'bg-white text-[#0d4f3c] shadow-sm'
                    : 'text-[#566b63] hover:text-[#172621]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
