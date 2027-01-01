import { useEffect, useRef, useState } from 'react';

export type FlipThemeId = 'emerald' | 'midnight' | 'parchment' | 'charcoal' | 'dusk';
export type FlipFontId = 'modern' | 'classic' | 'mono' | 'arabic';

export interface FlipThemeOption {
  id: FlipThemeId;
  label: string;
  backdropClass: string;
  cardTop: string;
  cardBottom: string;
  cardText: string;
  hingeColor: string;
  borderColor: string;
  accentText: string;
  labelText: string;
  swatch: string;
}

export interface FlipFontOption {
  id: FlipFontId;
  label: string;
  fontFamily: string;
  weightClass: string;
  trackingClass: string;
}

export const FLIP_THEMES: FlipThemeOption[] = [
  {
    id: 'emerald',
    label: 'زمردي داكن',
    backdropClass: 'bg-gradient-to-b from-[#082c21] via-[#0d4031] to-[#07241b]',
    cardTop: '#164d3b',
    cardBottom: '#0f3c2d',
    cardText: '#f5eedc',
    hingeColor: '#061f17',
    borderColor: 'rgba(228, 198, 120, 0.25)',
    accentText: '#e4c678',
    labelText: 'rgba(245, 238, 220, 0.72)',
    swatch: '#0d4f3c',
  },
  {
    id: 'midnight',
    label: 'كحلي ليلي',
    backdropClass: 'bg-gradient-to-b from-[#0b1320] via-[#111f35] to-[#09101c]',
    cardTop: '#1c2f4b',
    cardBottom: '#15243b',
    cardText: '#eef4ff',
    hingeColor: '#08101c',
    borderColor: 'rgba(125, 179, 255, 0.22)',
    accentText: '#7db3ff',
    labelText: 'rgba(218, 232, 255, 0.68)',
    swatch: '#1c2f4b',
  },
  {
    id: 'parchment',
    label: 'ورقي دافئ',
    backdropClass: 'bg-gradient-to-b from-[#f3ecdc] via-[#efe5cf] to-[#e7dac0]',
    cardTop: '#fffdf7',
    cardBottom: '#f4ecd8',
    cardText: '#1c2d27',
    hingeColor: '#cbbba0',
    borderColor: 'rgba(13, 79, 60, 0.14)',
    accentText: '#0d4f3c',
    labelText: 'rgba(28, 45, 39, 0.62)',
    swatch: '#efe5cf',
  },
  {
    id: 'charcoal',
    label: 'فحمي هادئ',
    backdropClass: 'bg-gradient-to-b from-[#121212] via-[#181818] to-[#0d0d0d]',
    cardTop: '#262626',
    cardBottom: '#1e1e1e',
    cardText: '#f4f4f2',
    hingeColor: '#080808',
    borderColor: 'rgba(255, 255, 255, 0.10)',
    accentText: '#e4c678',
    labelText: 'rgba(244, 244, 242, 0.60)',
    swatch: '#262626',
  },
  {
    id: 'dusk',
    label: 'فجر أرجواني',
    backdropClass: 'bg-gradient-to-b from-[#1f182e] via-[#2b2040] to-[#171123]',
    cardTop: '#382a52',
    cardBottom: '#2d2143',
    cardText: '#f6effd',
    hingeColor: '#120d1c',
    borderColor: 'rgba(235, 198, 134, 0.24)',
    accentText: '#ebc686',
    labelText: 'rgba(246, 239, 253, 0.68)',
    swatch: '#382a52',
  },
];

export const FLIP_FONTS: FlipFontOption[] = [
  {
    id: 'modern',
    label: 'هندسي حديث',
    fontFamily: '"IBM Plex Sans Arabic", system-ui, sans-serif',
    weightClass: 'font-bold',
    trackingClass: 'tracking-tight',
  },
  {
    id: 'classic',
    label: 'كلاسيكي عريض',
    fontFamily: 'Georgia, "Times New Roman", serif',
    weightClass: 'font-bold',
    trackingClass: 'tracking-normal',
  },
  {
    id: 'mono',
    label: 'رقمي أنيق',
    fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, Monaco, monospace',
    weightClass: 'font-extrabold',
    trackingClass: 'tracking-tight',
  },
  {
    id: 'arabic',
    label: 'خط عربي أصيل',
    fontFamily: '"Amiri", Georgia, serif',
    weightClass: 'font-bold',
    trackingClass: 'tracking-normal',
  },
];

interface FlipUnitCardProps {
  value: string;
  label: string;
  theme: FlipThemeOption;
  font: FlipFontOption;
  large?: boolean;
}

function FlipUnitCard({ value, label, theme, font, large = false }: FlipUnitCardProps) {
  const prevValueRef = useRef(value);
  const [previous, setPrevious] = useState(value);
  const [flipKey, setFlipKey] = useState(0);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      setPrevious(prevValueRef.current);
      prevValueRef.current = value;
      setFlipKey((k) => k + 1);
      setFlipping(true);
      const t = window.setTimeout(() => setFlipping(false), 560);
      return () => window.clearTimeout(t);
    }
  }, [value]);

  const sizeClass = large
    ? 'h-[104px] w-[88px] sm:h-[120px] sm:w-[102px]'
    : 'h-[82px] w-[72px] sm:h-[92px] sm:w-[82px]';
  const textClass = large
    ? 'text-[52px] sm:text-[60px]'
    : 'text-[40px] sm:text-[46px]';

  const digitStyle = {
    fontFamily: font.fontFamily,
    color: theme.cardText,
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className={`flip-stage relative select-none overflow-hidden rounded-2xl shadow-[0_14px_26px_-10px_rgba(0,0,0,0.45)] ${sizeClass}`}
        style={{
          border: `1px solid ${theme.borderColor}`,
          backgroundColor: theme.cardBottom,
        }}
      >
        {/* Static top half (new value) */}
        <div
          className="absolute inset-x-0 top-0 h-1/2 overflow-hidden rounded-t-2xl"
          style={{ backgroundColor: theme.cardTop }}
        >
          <div
            className={`flex h-[200%] w-full items-center justify-center leading-none tabular-nums ${textClass} ${font.weightClass} ${font.trackingClass}`}
            style={digitStyle}
          >
            {value}
          </div>
        </div>

        {/* Static bottom half (previous value while flipping, else new value) */}
        <div
          className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden rounded-b-2xl"
          style={{ backgroundColor: theme.cardBottom }}
        >
          <div
            className={`flex h-[200%] w-full -translate-y-1/2 items-center justify-center leading-none tabular-nums ${textClass} ${font.weightClass} ${font.trackingClass}`}
            style={digitStyle}
          >
            {flipping ? previous : value}
          </div>
        </div>

        {/* Animated top flap falling down */}
        {flipping && (
          <div
            key={`top-${flipKey}`}
            className="animate-flip-top absolute inset-x-0 top-0 z-10 h-1/2 overflow-hidden rounded-t-2xl"
            style={{ backgroundColor: theme.cardTop }}
          >
            <div
              className={`flex h-[200%] w-full items-center justify-center leading-none tabular-nums ${textClass} ${font.weightClass} ${font.trackingClass}`}
              style={digitStyle}
            >
              {previous}
            </div>
          </div>
        )}

        {/* Animated bottom flap rising up */}
        {flipping && (
          <div
            key={`bot-${flipKey}`}
            className="animate-flip-bottom absolute inset-x-0 bottom-0 z-20 h-1/2 overflow-hidden rounded-b-2xl"
            style={{ backgroundColor: theme.cardBottom }}
          >
            <div
              className={`flex h-[200%] w-full -translate-y-1/2 items-center justify-center leading-none tabular-nums ${textClass} ${font.weightClass} ${font.trackingClass}`}
              style={digitStyle}
            >
              {value}
            </div>
          </div>
        )}

        {/* Center split hinge line */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 z-30 h-[2px] -translate-y-1/2"
          style={{ backgroundColor: theme.hingeColor, opacity: 0.9 }}
        />

        {/* Side rivets */}
        <span
          className="pointer-events-none absolute left-1 top-1/2 z-30 h-2.5 w-1 -translate-y-1/2 rounded-full"
          style={{ backgroundColor: theme.hingeColor }}
        />
        <span
          className="pointer-events-none absolute right-1 top-1/2 z-30 h-2.5 w-1 -translate-y-1/2 rounded-full"
          style={{ backgroundColor: theme.hingeColor }}
        />
      </div>

      <span
        className="text-[10.5px] font-semibold"
        style={{ color: theme.labelText }}
      >
        {label}
      </span>
    </div>
  );
}

interface FlipClockDisplayProps {
  totalSeconds: number;
  themeId: FlipThemeId;
  fontId: FlipFontId;
  large?: boolean;
  showHours?: boolean;
}

export function FlipClockDisplay({
  totalSeconds,
  themeId,
  fontId,
  large = false,
  showHours,
}: FlipClockDisplayProps) {
  const theme = FLIP_THEMES.find((t) => t.id === themeId) ?? FLIP_THEMES[0];
  const font = FLIP_FONTS.find((f) => f.id === fontId) ?? FLIP_FONTS[0];

  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  const displayHours = showHours ?? hours > 0;

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div dir="ltr" className="flex items-start justify-center gap-2 sm:gap-2.5">
      {displayHours && (
        <>
          <FlipUnitCard value={pad(hours)} label="ساعة" theme={theme} font={font} large={large} />
          <div
            className={`flex flex-col items-center justify-center gap-2.5 ${
              large ? 'h-[104px] sm:h-[120px]' : 'h-[82px] sm:h-[92px]'
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.accentText }} />
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.accentText }} />
          </div>
        </>
      )}

      <FlipUnitCard value={pad(mins)} label="دقيقة" theme={theme} font={font} large={large} />

      <div
        className={`flex flex-col items-center justify-center gap-2.5 ${
          large ? 'h-[104px] sm:h-[120px]' : 'h-[82px] sm:h-[92px]'
        }`}
      >
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.accentText }} />
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.accentText }} />
      </div>

      <FlipUnitCard value={pad(secs)} label="ثانية" theme={theme} font={font} large={large} />
    </div>
  );
}
