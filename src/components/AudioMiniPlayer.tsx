import { Headphones, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';
import { ActiveAudioTrack } from '../types';
import { formatDuration } from '../data/islamicData';

interface AudioMiniPlayerProps {
  track: ActiveAudioTrack;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isPreviewMode: boolean;
  onTogglePlay: () => void;
  onSeekBy: (deltaSeconds: number) => void;
  onScrub: (nextTime: number) => void;
  onClose: () => void;
}

export function AudioMiniPlayer({
  track,
  isPlaying,
  currentTime,
  duration,
  isPreviewMode,
  onTogglePlay,
  onSeekBy,
  onScrub,
  onClose,
}: AudioMiniPlayerProps) {
  const safeDuration = Math.max(1, duration);
  const clampedTime = Math.min(safeDuration, Math.max(0, currentTime));
  const progressPercent = (clampedTime / safeDuration) * 100;

  return (
    <div
      role="region"
      aria-label="مشغل الصوت"
      className="z-40 shrink-0 border-t border-[#dde7e2] bg-white/98 px-4 pb-2.5 pt-2.5 shadow-[0_-8px_24px_-12px_rgba(13,79,60,0.18)] backdrop-blur-md"
    >
      {/* Top Row: Track metadata + Close */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {track.thumbnail ? (
            <img
              src={track.thumbnail}
              alt={track.subtitle}
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded-xl object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0d4f3c] text-[#f2dfaa]">
              <Headphones className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#172621]">
              {track.title}
            </p>
            <p className="truncate text-[11px] text-[#566b63]">
              {track.subtitle}
              {isPreviewMode ? ' · معاينة تفاعلية' : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق المشغل"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6a7f77] hover:bg-[#f2f6f4] hover:text-[#172621]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Progress Scrubber Bar */}
      <div className="mt-2 flex items-center gap-2">
        <span
          dir="ltr"
          className="w-10 shrink-0 text-right text-[10px] font-medium text-[#566b63] tabular-nums"
        >
          {formatDuration(clampedTime)}
        </span>

        <div className="relative flex flex-1 items-center">
          <input
            type="range"
            min={0}
            max={safeDuration}
            step={1}
            value={Math.floor(clampedTime)}
            onChange={(e) => onScrub(Number(e.target.value))}
            aria-label="تتبع وقت التشغيل"
            dir="ltr"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#e3ece8] accent-[#146c53]"
            style={{
              background: `linear-gradient(to right, #146c53 ${progressPercent}%, #e3ece8 ${progressPercent}%)`,
            }}
          />
        </div>

        <span
          dir="ltr"
          className="w-10 shrink-0 text-left text-[10px] font-medium text-[#788c84] tabular-nums"
        >
          {formatDuration(safeDuration)}
        </span>
      </div>

      {/* Controls: Back 15s, Play/Pause, Forward 15s */}
      <div className="mt-1.5 flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={() => onSeekBy(-15)}
          aria-label="تأخير 15 ثانية"
          className="flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold text-[#3f574f] transition-colors hover:bg-[#f1f6f3] active:scale-95"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span className="tabular-nums">15</span>
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#146c53] text-white shadow-[0_6px_16px_-6px_rgba(20,108,83,0.5)] transition-transform duration-150 hover:bg-[#0f5a44] active:scale-95"
        >
          {isPlaying ? (
            <Pause className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
          ) : (
            <Play
              className="h-4.5 w-4.5 fill-current translate-x-[-1px]"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSeekBy(15)}
          aria-label="تقديم 15 ثانية"
          className="flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold text-[#3f574f] transition-colors hover:bg-[#f1f6f3] active:scale-95"
        >
          <span className="tabular-nums">15</span>
          <RotateCw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
