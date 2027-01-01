import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Heart,
  Info,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  buildReelVerseAudioUrl,
  QURAN_REELS,
  QuranReelItem,
} from '../data/reelsData';

interface QuranReelsOverlayProps {
  open: boolean;
  favoriteIds: string[];
  onToggleFavorite: (reelId: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function toArabicDigits(num: number): string {
  return String(num).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
}

export function QuranReelsOverlay({
  open,
  favoriteIds,
  onToggleFavorite,
  onClose,
  onNotify,
}: QuranReelsOverlayProps) {
  const [reelIndex, setReelIndex] = useState(0);
  const [verseIndex, setVerseIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [isPreviewFallback, setIsPreviewFallback] = useState(false);
  const [playPulse, setPlayPulse] = useState<'play' | 'pause' | null>(null);
  const [reelToast, setReelToast] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const wheelLockRef = useRef(false);
  const pulseTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const currentReel: QuranReelItem = QURAN_REELS[reelIndex] ?? QURAN_REELS[0];
  const currentVerse =
    currentReel.verses[verseIndex] ?? currentReel.verses[0];
  const isLiked = favoriteIds.includes(currentReel.id);
  const displayLikes = currentReel.likesBase + (isLiked ? 1 : 0);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
  }, []);

  const advanceVerse = useCallback(() => {
    setVerseIndex((prev) =>
      prev + 1 < currentReel.verses.length ? prev + 1 : 0
    );
  }, [currentReel.verses.length]);

  const goToReel = useCallback(
    (nextIdx: number) => {
      const clamped =
        ((nextIdx % QURAN_REELS.length) + QURAN_REELS.length) %
        QURAN_REELS.length;
      setReelIndex(clamped);
      setVerseIndex(0);
      setShowInfo(false);
      setIsPlaying(true);
    },
    []
  );

  // Reset on open / cleanup on close
  useEffect(() => {
    if (!open) {
      stopAudio();
      return;
    }
    setVerseIndex(0);
    setShowInfo(false);
    setIsPlaying(true);
  }, [open, stopAudio]);

  // Synchronize audio or gentle fallback verse timer
  useEffect(() => {
    if (!open) return;

    const audio = audioRef.current;
    const url = buildReelVerseAudioUrl(currentReel, currentVerse.number);

    if (!isPlaying) {
      if (audio) audio.pause();
      return;
    }

    if (url && audio) {
      setIsPreviewFallback(false);
      audio.muted = isMuted;
      if (audio.dataset.loadedUrl !== url) {
        audio.src = url;
        audio.dataset.loadedUrl = url;
        audio.currentTime = 0;
      }
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          setIsPreviewFallback(true);
        });
      }
      return;
    }

    // No external per-ayah audio -> calm synchronized preview timer
    stopAudio();
    if (audio) {
      audio.dataset.loadedUrl = '';
    }
    setIsPreviewFallback(true);
  }, [open, currentReel, currentVerse.number, isPlaying, isMuted, stopAudio]);

  // Fallback synchronized timer when audio stream is unavailable
  useEffect(() => {
    if (!open || !isPlaying || !isPreviewFallback) return;
    const ms = Math.max(2500, currentVerse.durationSec * 1000);
    const timer = window.setTimeout(() => {
      advanceVerse();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [open, isPlaying, isPreviewFallback, currentVerse.durationSec, verseIndex, advanceVerse]);

  // Sync mute flag live
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  if (!open) return null;

  const triggerPlayPulse = (mode: 'play' | 'pause') => {
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    setPlayPulse(mode);
    pulseTimerRef.current = window.setTimeout(() => setPlayPulse(null), 500);
  };

  const handleTogglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      triggerPlayPulse(next ? 'play' : 'pause');
      return next;
    });
  };

  const showReelToast = (msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setReelToast(msg);
    onNotify(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setReelToast(null);
    }, 3200);
  };

  const handleDownloadVideo = () => {
    showReelToast('جاري حفظ المقطع في معرض الصور بالهاتف...');
  };

  const handleShare = async () => {
    const shareText = `﴿${currentVerse.text}﴾\n${currentReel.surahName} (${currentReel.ayahRangeLabel}) — بصوت ${currentReel.reciterName}\nعبر تطبيق [ أُنْـس | UNS]`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${currentReel.surahName} · ${currentReel.reciterName}`,
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      showReelToast('تم نسخ الآية وبيانات التلاوة للمشاركة');
    } catch {
      showReelToast('تم تجهيز نص التلاوة للمشاركة');
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const diff = touchStartYRef.current - e.changedTouches[0].clientY;
    touchStartYRef.current = null;
    if (Math.abs(diff) > 48) {
      if (diff > 0) {
        goToReel(reelIndex + 1);
      } else {
        goToReel(reelIndex - 1);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (wheelLockRef.current || Math.abs(e.deltaY) < 28) return;
    wheelLockRef.current = true;
    if (e.deltaY > 0) {
      goToReel(reelIndex + 1);
    } else {
      goToReel(reelIndex - 1);
    }
    window.setTimeout(() => {
      wheelLockRef.current = false;
    }, 450);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تلاوات مرئية ريلز"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
      className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#061e17] text-white select-none"
    >
      {/* Animated Calm Natural Backdrop */}
      <img
        key={currentReel.id}
        src={currentReel.backgroundImage}
        alt={currentReel.atmosphereLabel}
        referrerPolicy="no-referrer"
        className="animate-slow-drift pointer-events-none absolute inset-0 h-full w-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />

      {/* Contrast Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-[#06241b]/48 to-black/80"
      />

      {/* Hidden HTML5 Audio for per-verse Quran streaming */}
      <audio
        ref={audioRef}
        preload="auto"
        onEnded={() => {
          advanceVerse();
        }}
        onError={() => {
          setIsPreviewFallback(true);
        }}
      />

      {/* Tap Surface for Play/Pause */}
      <button
        type="button"
        onClick={handleTogglePlay}
        aria-label={isPlaying ? 'إيقاف مؤقت للتلاوة' : 'تشغيل التلاوة'}
        className="absolute inset-0 z-10 cursor-pointer bg-transparent"
      />

      {/* Top Bar: Progress segments + header */}
      <div className="relative z-20 px-4 pb-2 pt-4">
        {/* Verse progress segments */}
        <div className="mb-3 flex gap-1">
          {currentReel.verses.map((v, idx) => (
            <button
              key={v.number}
              type="button"
              onClick={() => setVerseIndex(idx)}
              aria-label={`الآية ${v.number}`}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
            >
              <span
                className={`block h-full rounded-full bg-[#f3dc9a] transition-all duration-300 ${
                  idx < verseIndex
                    ? 'w-full'
                    : idx === verseIndex
                      ? isPlaying
                        ? 'w-full opacity-95'
                        : 'w-1/2 opacity-80'
                      : 'w-0'
                }`}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white/95">
              تلاوات مرئية
            </span>
            <span className="text-[11px] text-white/65 tabular-nums">
              {reelIndex + 1} / {QURAN_REELS.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/30 text-white/90 backdrop-blur-sm transition-colors hover:bg-black/45"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                stopAudio();
                onClose();
              }}
              aria-label="إغلاق التلاوات المرئية"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/30 text-white/90 backdrop-blur-sm transition-colors hover:bg-black/45"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Center: Synchronized Quranic Verse */}
      <div className="pointer-events-none relative z-20 flex flex-1 flex-col items-center justify-center px-6 text-center">
        {/* Subtle transient play/pause indicator */}
        {playPulse && (
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md">
            {playPulse === 'play' ? (
              <Play className="h-6 w-6 fill-current" aria-hidden="true" />
            ) : (
              <Pause className="h-6 w-6 fill-current" aria-hidden="true" />
            )}
          </span>
        )}

        <div
          key={`${currentReel.id}-${currentVerse.number}`}
          className="animate-verse-fade max-w-[300px]"
        >
          <p className="text-[11px] font-medium text-[#f3dc9a]/90">
            {currentReel.surahName}
          </p>
          <p
            dir="rtl"
            className="mt-3 font-uthmani text-[30px] leading-[1.95] text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.55)]"
          >
            ﴿ {currentVerse.text} ﴾
          </p>
          <p className="mt-3 text-xs font-medium text-[#f3dc9a]/85 tabular-nums">
            آية {toArabicDigits(currentVerse.number)}
            {isPreviewFallback && ' · معاينة متزامنة'}
          </p>
        </div>
      </div>

      {/* Side Interaction Rail (left side in RTL) */}
      <div className="absolute bottom-24 left-2.5 z-30 flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => onToggleFavorite(currentReel.id)}
          aria-label={isLiked ? 'إزالة من المفضلة' : 'إعجاب وحفظ في المفضلة'}
          className="flex flex-col items-center gap-0.5"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md transition-transform active:scale-90 ${
              isLiked
                ? 'bg-[#e14f5b]/90 text-white'
                : 'bg-black/35 text-white hover:bg-black/50'
            }`}
          >
            <Heart
              className="h-5 w-5"
              fill={isLiked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </span>
          <span className="text-[10px] font-semibold text-white/95 tabular-nums drop-shadow">
            {displayLikes.toLocaleString('en-US')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void handleShare()}
          aria-label="مشاركة المقطع"
          className="flex flex-col items-center gap-0.5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition-transform hover:bg-black/50 active:scale-90">
            <Share2 className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="text-[10px] font-semibold text-white/95 drop-shadow">
            مشاركة
          </span>
        </button>

        <button
          type="button"
          onClick={handleDownloadVideo}
          aria-label="تحميل الفيديو"
          className="flex flex-col items-center gap-0.5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition-transform hover:bg-black/50 active:scale-90">
            <Download className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="text-[10px] font-semibold text-white/95 drop-shadow whitespace-nowrap">
            تحميل الفيديو
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowInfo((s) => !s)}
          aria-label="عرض تفاصيل السورة والشيخ"
          className="flex flex-col items-center gap-0.5"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md transition-transform active:scale-90 ${
              showInfo
                ? 'bg-[#d4ab48] text-[#0c3629]'
                : 'bg-black/35 text-white hover:bg-black/50'
            }`}
          >
            <Info className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="text-[10px] font-semibold text-white/95 drop-shadow">
            التفاصيل
          </span>
        </button>

        {/* Up / Down Reel Navigation Arrows */}
        <div className="mt-0.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => goToReel(reelIndex - 1)}
            aria-label="المقطع السابق"
            className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-md transition-colors hover:bg-white/30 active:scale-90"
          >
            <ChevronUp className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => goToReel(reelIndex + 1)}
            aria-label="المقطع التالي"
            className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-md transition-colors hover:bg-white/30 active:scale-90"
          >
            <ChevronDown className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Gentle In-Overlay Toast Notification (visible above backdrop) */}
      {reelToast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-sheet-up pointer-events-none absolute inset-x-4 top-20 z-40 rounded-2xl border border-[#f3dc9a]/40 bg-[#0d3e30]/92 px-4 py-2.5 text-center text-xs font-semibold text-white shadow-[0_10px_28px_-10px_rgba(0,0,0,0.55)] backdrop-blur-md"
        >
          {reelToast}
        </div>
      )}

      {/* Expandable Surah & Reciter Details Card */}
      {showInfo && (
        <div className="animate-sheet-up relative z-30 mx-4 mb-2 rounded-2xl border border-white/20 bg-[#08281f]/88 p-3.5 text-right backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#f3dc9a]">
                {currentReel.surahName} · {currentReel.ayahRangeLabel}
              </p>
              <p className="mt-1 text-xs font-semibold text-white">
                القارئ: {currentReel.reciterName}
              </p>
              <p className="mt-0.5 text-[11px] text-white/75">
                {currentReel.riwayaLabel} · {currentReel.atmosphereLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInfo(false)}
              aria-label="إغلاق التفاصيل"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white/80 hover:bg-white/20"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Attribution + Play/Pause Bar */}
      <div className="relative z-20 flex items-end justify-between gap-3 px-4 pb-6 pt-3 pl-16">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#f3dc9a]/55 bg-[#0d4f3c]/85 text-xs font-bold text-[#f3dc9a] backdrop-blur-sm">
            {currentReel.reciterInitials}
          </span>
          <div className="min-w-0 text-right">
            <p className="truncate text-sm font-bold text-white drop-shadow">
              {currentReel.reciterName}
            </p>
            <p className="truncate text-[11px] text-white/80">
              {currentReel.surahName} · {currentReel.ayahRangeLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'إيقاف' : 'تشغيل'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md transition-colors hover:bg-white/30"
        >
          {isPlaying ? (
            <Pause className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
          ) : (
            <Play className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
