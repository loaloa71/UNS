import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import {
  CheckCircle2,
  Copy,
  Headphones,
  Lock,
  MessageCircle,
  Pause,
  Play,
  ShieldAlert,
  Unlock,
  Users,
  WifiOff,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { ALL_114_SURAHS, FULL_RECITERS } from '../data/extraData';
import {
  getAllDownloadedAudio,
  OfflineAudioRecord,
} from '../utils/audioOfflineDb';
import { StudentProfile } from '../utils/studySocialService';
import {
  FLIP_THEMES,
  FlipClockDisplay,
  FlipFontId,
  FlipThemeId,
} from './FlipClockDisplay';
import { StudyRoomChatPanel } from './StudyRoomChatPanel';

const EMERGENCY_PHRASE = 'أحتاج للخروج للضرورة';

export interface StudyRoomInfo {
  code: string;
  name: string;
  participants: string[];
}

export interface StudyLockOverlayProps {
  open: boolean;
  mode: 'timer' | 'stopwatch' | 'pomodoro';
  initialSeconds: number;
  themeId: FlipThemeId;
  fontId: FlipFontId;
  sessionTitle: string;
  strictLock?: boolean;
  room?: StudyRoomInfo | null;
  profile?: StudentProfile | null;
  isCloudConnected?: boolean;
  chatMuted?: boolean;
  onToggleChatMute?: () => void;
  onComplete: (studiedSeconds: number) => void;
  onNotify: (msg: string) => void;
}

interface EmbeddedTrack {
  id: string;
  title: string;
  subtitle: string;
  source: 'offline' | 'online';
  url?: string;
  blob?: Blob;
}

const FEATURED_ONLINE_SURAHS = [1, 18, 36, 55, 56, 67, 78, 87, 112, 113, 114];

export function StudyLockOverlay({
  open,
  mode,
  initialSeconds,
  themeId,
  fontId,
  sessionTitle,
  strictLock = true,
  room,
  profile,
  isCloudConnected = false,
  chatMuted = false,
  onToggleChatMute,
  onComplete,
  onNotify,
}: StudyLockOverlayProps) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [chatExpanded, setChatExpanded] = useState(false);
  const [callPausedBanner, setCallPausedBanner] = useState(false);

  // Emergency exit state (strict mode only)
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [emergencyCountdown, setEmergencyCountdown] = useState(10);
  const [emergencyPhraseInput, setEmergencyPhraseInput] = useState('');

  // Auto-pause/resume tracking for incoming phone calls / backgrounding
  const autoPausedByCallRef = useRef(false);
  const isPausedRef = useRef(isPaused);
  const isFinishedRef = useRef(isFinished);
  const wasAudioPlayingRef = useRef(false);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);
  useEffect(() => {
    isFinishedRef.current = isFinished;
  }, [isFinished]);

  // Embedded mini audio player state (works completely inside lock screen)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const [playerExpanded, setPlayerExpanded] = useState(false);
  const [audioSourceTab, setAudioSourceTab] = useState<'offline' | 'online'>('offline');
  const [offlineRecords, setOfflineRecords] = useState<OfflineAudioRecord[]>([]);
  const [activeTrack, setActiveTrack] = useState<EmbeddedTrack | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioPlayingRef = useRef(audioPlaying);
  useEffect(() => {
    audioPlayingRef.current = audioPlaying;
  }, [audioPlaying]);

  const theme = useMemo(
    () => FLIP_THEMES.find((t) => t.id === themeId) ?? FLIP_THEMES[0],
    [themeId]
  );

  // Reset clock whenever overlay opens
  useEffect(() => {
    if (!open) return;
    setSecondsLeft(Math.max(10, initialSeconds));
    setElapsedSeconds(0);
    setIsPaused(false);
    setIsFinished(false);
    setPlayerExpanded(false);
    setChatExpanded(false);
    setEmergencyOpen(false);
    setEmergencyCountdown(10);
    setEmergencyPhraseInput('');
    setCallPausedBanner(false);
    autoPausedByCallRef.current = false;
    wasAudioPlayingRef.current = false;
    void getAllDownloadedAudio().then((items) => {
      setOfflineRecords(items);
      if (items.length === 0) {
        setAudioSourceTab('online');
      }
    });
  }, [open, initialSeconds]);

  // 10-second countdown while Emergency Exit dialog is open
  useEffect(() => {
    if (!open || !emergencyOpen) {
      setEmergencyCountdown(10);
      return;
    }
    const id = window.setInterval(() => {
      setEmergencyCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, emergencyOpen]);

  // Auto-pause when interrupted (incoming phone call / app moved to background) & auto-resume when back
  useEffect(() => {
    if (!open) return;

    const handleInterruptionStart = () => {
      if (isFinishedRef.current) return;
      if (!isPausedRef.current) {
        autoPausedByCallRef.current = true;
        setIsPaused(true);
        setCallPausedBanner(true);
      }
      if (audioPlayingRef.current && audioRef.current) {
        wasAudioPlayingRef.current = true;
        audioRef.current.pause();
        setAudioPlaying(false);
      }
    };

    const handleInterruptionEnd = () => {
      if (isFinishedRef.current) return;
      if (autoPausedByCallRef.current) {
        autoPausedByCallRef.current = false;
        setIsPaused(false);
        setCallPausedBanner(false);
        onNotify('تم استئناف المؤقت تلقائياً بعد انتهاء المكالمة والعودة للجلسة');
      }
      if (wasAudioPlayingRef.current && audioRef.current) {
        wasAudioPlayingRef.current = false;
        audioRef.current
          .play()
          .then(() => setAudioPlaying(true))
          .catch(() => {});
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        handleInterruptionStart();
      } else {
        handleInterruptionEnd();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);

    let removeCapListener: (() => void) | null = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          handleInterruptionStart();
        } else {
          handleInterruptionEnd();
        }
      })
        .then((h) => {
          removeCapListener = () => {
            void h.remove();
          };
        })
        .catch(() => {});
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      removeCapListener?.();
    };
  }, [open, onNotify]);

  // Cleanup audio on close
  useEffect(() => {
    if (open) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setActiveTrack(null);
    setAudioPlaying(false);
  }, [open]);

  // Timer tick
  useEffect(() => {
    if (!open || isPaused || isFinished) return;
    const timer = window.setInterval(() => {
      if (mode === 'stopwatch') {
        setElapsedSeconds((e) => e + 1);
      } else {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsFinished(true);
            onNotify('أحسنت! انتهت جلسة المذاكرة، يمكنك الآن الخروج');
            return 0;
          }
          return prev - 1;
        });
        setElapsedSeconds((e) => e + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, isPaused, isFinished, mode, onNotify]);

  const onlineTracks = useMemo<EmbeddedTrack[]>(() => {
    const reciter = FULL_RECITERS[0];
    if (!reciter) return [];
    const base = reciter.serverUrl
      ? reciter.serverUrl.replace(/\/+$/, '')
      : `https://download.quranicaudio.com/quran/${reciter.audioSlug}`;
    return FEATURED_ONLINE_SURAHS.map((num) => {
      const s = ALL_114_SURAHS.find((item) => item.number === num);
      const padded = String(num).padStart(3, '0');
      return {
        id: `online-${reciter.id}-${num}`,
        title: s ? s.name : `سورة رقم ${num}`,
        subtitle: `${reciter.name} (أونلاين)`,
        source: 'online',
        url: `${base}/${padded}.mp3`,
      };
    });
  }, []);

  const offlineTracks = useMemo<EmbeddedTrack[]>(
    () =>
      offlineRecords.map((r) => ({
        id: `offline-${r.id}`,
        title: r.title,
        subtitle: `${r.subtitle} (بدون نت)`,
        source: 'offline',
        url: r.audioUrl,
        blob: r.blob,
      })),
    [offlineRecords]
  );

  const playEmbeddedTrack = (track: EmbeddedTrack) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (activeTrack?.id === track.id) {
      if (audioPlaying) {
        audio.pause();
        setAudioPlaying(false);
      } else {
        audio.play().then(() => setAudioPlaying(true)).catch(() => {
          onNotify('تعذر تشغيل الصوت حالياً');
        });
      }
      return;
    }

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    let nextSrc = track.url ?? '';
    if (track.blob) {
      nextSrc = URL.createObjectURL(track.blob);
      blobUrlRef.current = nextSrc;
    }

    if (!nextSrc) {
      onNotify('هذا المقطع غير متاح للتشغيل حالياً');
      return;
    }

    audio.src = nextSrc;
    audio.currentTime = 0;
    setActiveTrack(track);
    audio
      .play()
      .then(() => setAudioPlaying(true))
      .catch(() => {
        setAudioPlaying(false);
        onNotify('تحقق من اتصال الإنترنت أو اختر مقطعاً من التنزيلات');
      });
  };

  const handleTogglePlayCurrent = () => {
    const audio = audioRef.current;
    if (!audio || !activeTrack) {
      setPlayerExpanded(true);
      return;
    }
    if (audioPlaying) {
      audio.pause();
      setAudioPlaying(false);
    } else {
      audio
        .play()
        .then(() => setAudioPlaying(true))
        .catch(() => onNotify('تعذر استئناف التشغيل'));
    }
  };

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    onNotify(`تم نسخ كود الغرفة: ${room.code}`);
  };

  if (!open) return null;

  const canExit =
    !strictLock || isFinished || (mode === 'stopwatch' && elapsedSeconds >= 10);
  const displayedSeconds = mode === 'stopwatch' ? elapsedSeconds : secondsLeft;
  const isLightTheme = themeId === 'parchment';
  const studiedSoFar = Math.max(elapsedSeconds, initialSeconds - secondsLeft);
  const emergencyUnlocked =
    emergencyCountdown === 0 ||
    emergencyPhraseInput.trim().replace(/\s+/g, ' ') === EMERGENCY_PHRASE;

  return (
    <div
      className={`safe-area-overlay fixed inset-0 z-[90] flex flex-col justify-between overflow-hidden px-4 py-5 ${theme.backdropClass}`}
      role="dialog"
      aria-modal="true"
      aria-label="وضع قفل المذاكرة"
    >
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => setAudioPlaying(false)}
      />

      {/* Top lock header */}
      <div className="mx-auto flex w-full max-w-[440px] items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (!canExit) {
              onNotify('وضع القفل الصارم مفعّل — للظروف الطارئة اضغط «خروج طارئ»');
            }
          }}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold backdrop-blur-sm ${
            isLightTheme
              ? 'bg-[#0d4f3c]/10 text-[#0d4f3c] ring-1 ring-[#0d4f3c]/20'
              : 'bg-white/10 text-white ring-1 ring-white/15'
          }`}
        >
          {canExit ? (
            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {!strictLock
              ? 'الوضع العادي — تتبّع مرن'
              : canExit
                ? 'انتهى الوقت — مسموح بالخروج'
                : 'القفل الصارم مفعّل'}
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          {room && (
            <button
              type="button"
              onClick={handleCopyCode}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-bold ${
                isLightTheme
                  ? 'bg-[#0d4f3c] text-white'
                  : 'bg-[#e4c678] text-[#0c2d23]'
              }`}
            >
              <Users className="h-3 w-3" aria-hidden="true" />
              <span dir="ltr" className="tracking-widest">
                {room.code}
              </span>
              <Copy className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          {strictLock && !isFinished ? (
            <button
              type="button"
              onClick={() => {
                setEmergencyCountdown(10);
                setEmergencyPhraseInput('');
                setEmergencyOpen(true);
              }}
              aria-label="خروج طارئ"
              className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-bold transition-colors ${
                isLightTheme
                  ? 'bg-[#fdeceb] text-[#b42318] ring-1 ring-[#f2c1bc]'
                  : 'bg-white/12 text-white/85 ring-1 ring-white/20 hover:bg-[#b42318]/80 hover:text-white'
              }`}
            >
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              <span>خروج طارئ</span>
            </button>
          ) : !strictLock ? (
            <button
              type="button"
              onClick={() => onComplete(studiedSoFar)}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-bold ${
                isLightTheme
                  ? 'bg-[#0d4f3c] text-white'
                  : 'bg-white/15 text-white ring-1 ring-white/20'
              }`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إنهاء وخروج</span>
            </button>
          ) : null}
        </div>
      </div>

      {callPausedBanner && (
        <div className="mx-auto mt-2 w-full max-w-[440px] rounded-2xl bg-[#faf4e4]/95 px-3 py-2 text-center text-[11px] font-bold text-[#7c5c12]">
          تم إيقاف المؤقت تلقائياً بسبب مكالمة أو انتقال مؤقت — سيُستأنف عند عودتك
        </div>
      )}

      {/* Center Focus Stage */}
      <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col items-center justify-center gap-5 py-4 text-center">
        <div>
          <p
            className="text-xs font-semibold"
            style={{ color: theme.accentText }}
          >
            {room
              ? `غرفة مذاكرة جماعية: ${room.name}`
              : mode === 'pomodoro'
                ? 'جلسة بومودورو مركّزة'
                : mode === 'stopwatch'
                  ? 'مؤقّت تصاعدي مفتوح'
                  : 'جلسة مذاكرة فردية'}
          </p>
          <h2
            className="mt-1 text-lg font-bold"
            style={{ color: theme.cardText }}
          >
            {sessionTitle || 'تركيز كامل دون تشتّت'}
          </h2>
        </div>

        <FlipClockDisplay
          totalSeconds={displayedSeconds}
          themeId={themeId}
          fontId={fontId}
          large
          showHours={displayedSeconds >= 3600}
        />

        {/* Group Room Participants strip */}
        {room && (
          <div
            className={`flex flex-wrap items-center justify-center gap-1.5 rounded-2xl px-3 py-2 ${
              isLightTheme
                ? 'bg-[#0d4f3c]/8 ring-1 ring-[#0d4f3c]/15'
                : 'bg-white/8 ring-1 ring-white/12'
            }`}
          >
            {room.participants.map((p, idx) => (
              <span
                key={`${p}-${idx}`}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  isLightTheme
                    ? 'bg-white/80 text-[#0d4f3c]'
                    : 'bg-black/25 text-white/90'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {p}
              </span>
            ))}
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-2.5">
          {!isFinished && (
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className={`flex h-11 items-center gap-2 rounded-2xl px-5 text-xs font-bold shadow-sm transition-transform active:scale-95 ${
                isLightTheme
                  ? 'bg-[#0d4f3c]/12 text-[#0d4f3c] ring-1 ring-[#0d4f3c]/20'
                  : 'bg-white/12 text-white ring-1 ring-white/20'
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>استئناف</span>
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>إيقاف مؤقت</span>
                </>
              )}
            </button>
          )}

          {canExit ? (
            <button
              type="button"
              onClick={() => onComplete(Math.max(elapsedSeconds, initialSeconds - secondsLeft))}
              className="flex h-11 items-center gap-2 rounded-2xl bg-[#e4c678] px-6 text-xs font-bold text-[#0b382b] shadow-lg transition-transform active:scale-95"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {mode === 'stopwatch' ? 'إنهاء وحفظ الجلسة' : 'إنهاء الجلسة والعودة'}
              </span>
            </button>
          ) : (
            <div
              className={`flex h-11 items-center gap-1.5 rounded-2xl px-4 text-[11px] font-semibold ${
                isLightTheme ? 'text-[#566b63]' : 'text-white/70'
              }`}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>الخروج متاح بعد انتهاء الوقت</span>
            </div>
          )}
        </div>
      </div>

      {/* Optional Expandable Group Study Chat inside Lock Screen */}
      {room && profile && chatExpanded && (
        <div className="mx-auto mb-2 w-full max-w-[440px]">
          <StudyRoomChatPanel
            roomCode={room.code}
            profile={profile}
            isCloudConnected={isCloudConnected}
            muted={chatMuted}
            onToggleMute={() => onToggleChatMute?.()}
            darkSurface={!isLightTheme}
            compact
            onNotify={onNotify}
          />
        </div>
      )}

      {/* Embedded Mini Audio Player (Quran & Offline Downloads inside Lock Screen) */}
      <div
        className={`mx-auto w-full max-w-[440px] overflow-hidden rounded-3xl shadow-xl backdrop-blur-md ${
          isLightTheme
            ? 'bg-white/90 text-[#172621] ring-1 ring-[#0d4f3c]/15'
            : 'bg-black/40 text-white ring-1 ring-white/15'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleTogglePlayCurrent}
              aria-label={audioPlaying ? 'إيقاف الصوت' : 'تشغيل الصوت'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform active:scale-95 ${
                isLightTheme
                  ? 'bg-[#0d4f3c] text-white'
                  : 'bg-[#e4c678] text-[#0c2d23]'
              }`}
            >
              {audioPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">
                {activeTrack ? activeTrack.title : 'مشغّل صوتيات المذاكرة'}
              </p>
              <p
                className={`truncate text-[10.5px] ${
                  isLightTheme ? 'text-[#566b63]' : 'text-white/65'
                }`}
              >
                {activeTrack
                  ? activeTrack.subtitle
                  : 'قرآن أو بودكاست دون مغادرة وضع القفل'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {room && profile && (
              <button
                type="button"
                onClick={() => {
                  setChatExpanded((c) => !c);
                  setPlayerExpanded(false);
                }}
                className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold ${
                  chatExpanded
                    ? isLightTheme
                      ? 'bg-[#0d4f3c] text-white'
                      : 'bg-[#e4c678] text-[#0c2d23]'
                    : isLightTheme
                      ? 'bg-[#eef6f2] text-[#0d4f3c]'
                      : 'bg-white/10 text-white'
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>الشات</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setPlayerExpanded((e) => !e);
                setChatExpanded(false);
              }}
              className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold ${
                isLightTheme
                  ? 'bg-[#eef6f2] text-[#0d4f3c]'
                  : 'bg-white/10 text-white'
              }`}
            >
              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              <span>القائمة</span>
              {playerExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {playerExpanded && (
          <div
            className={`border-t px-3 pb-3 pt-2.5 ${
              isLightTheme ? 'border-[#e2ebe7]' : 'border-white/10'
            }`}
          >
            <div className="mb-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setAudioSourceTab('offline')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-bold ${
                  audioSourceTab === 'offline'
                    ? isLightTheme
                      ? 'bg-[#0d4f3c] text-white'
                      : 'bg-[#e4c678] text-[#0c2d23]'
                    : isLightTheme
                      ? 'bg-[#f3f8f6] text-[#566b63]'
                      : 'bg-white/10 text-white/75'
                }`}
              >
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>التنزيلات ({offlineTracks.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setAudioSourceTab('online')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-bold ${
                  audioSourceTab === 'online'
                    ? isLightTheme
                      ? 'bg-[#0d4f3c] text-white'
                      : 'bg-[#e4c678] text-[#0c2d23]'
                    : isLightTheme
                      ? 'bg-[#f3f8f6] text-[#566b63]'
                      : 'bg-white/10 text-white/75'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                <span>القرآن أونلاين</span>
              </button>
            </div>

            <div className="mobile-scroll max-h-36 space-y-1 overflow-y-auto">
              {(audioSourceTab === 'offline' ? offlineTracks : onlineTracks).length ===
              0 ? (
                <p
                  className={`py-4 text-center text-[11px] ${
                    isLightTheme ? 'text-[#566b63]' : 'text-white/65'
                  }`}
                >
                  لا توجد مقاطع منزّلة بعد. يمكنك التشغيل من تبويب «القرآن أونلاين» أو تنزيل السور من قسم الصوتيات.
                </p>
              ) : (
                (audioSourceTab === 'offline' ? offlineTracks : onlineTracks).map(
                  (track) => {
                    const active = activeTrack?.id === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => playEmbeddedTrack(track)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-right transition-colors ${
                          active
                            ? isLightTheme
                              ? 'bg-[#eef6f2] text-[#0d4f3c] ring-1 ring-[#146c53]/25'
                              : 'bg-[#e4c678]/20 text-[#f3dc9a]'
                            : isLightTheme
                              ? 'hover:bg-[#f5f8f6]'
                              : 'hover:bg-white/10'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">{track.title}</p>
                          <p
                            className={`truncate text-[10px] ${
                              isLightTheme ? 'text-[#566b63]' : 'text-white/60'
                            }`}
                          >
                            {track.subtitle}
                          </p>
                        </div>
                        {active && audioPlaying ? (
                          <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  }
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* Emergency Exit Confirmation Modal (Strict Mode) */}
      {emergencyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد الخروج الطارئ"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm"
        >
          <div className="w-full max-w-[360px] rounded-3xl bg-white p-5 text-right text-[#172621] shadow-2xl">
            <div className="flex items-center gap-2 text-[#b42318]">
              <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-bold">تأكيد الخروج الطارئ</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#566b63]">
              مخصص للظروف الطارئة الحقيقية فقط. للمتابعة، انتظر انتهاء العدّ
              التنازلي ({emergencyCountdown} ث) أو اكتب جملة التأكيد التالية:
            </p>

            <div className="mt-2.5 rounded-xl bg-[#faf4e4] px-3 py-2 text-center text-xs font-bold text-[#7c5c12]">
              {EMERGENCY_PHRASE}
            </div>

            <input
              type="text"
              value={emergencyPhraseInput}
              onChange={(e) => setEmergencyPhraseInput(e.target.value)}
              placeholder="اكتب جملة التأكيد هنا..."
              className="mt-2.5 h-10 w-full rounded-xl bg-[#f5f8f6] px-3 text-xs text-[#172621] ring-1 ring-[#d8e3dd] focus:outline-none focus:ring-2 focus:ring-[#146c53]/40"
            />

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setEmergencyOpen(false)}
                className="flex-1 rounded-xl bg-[#eef5f2] py-2.5 text-xs font-bold text-[#0d4f3c]"
              >
                البقاء في المذاكرة
              </button>
              <button
                type="button"
                disabled={!emergencyUnlocked}
                onClick={() => {
                  setEmergencyOpen(false);
                  onNotify('تم الخروج الطارئ وحفظ وقت المذاكرة حتى الآن');
                  onComplete(studiedSoFar);
                }}
                className="flex-1 rounded-xl bg-[#b42318] py-2.5 text-xs font-bold text-white disabled:opacity-45"
              >
                {emergencyUnlocked
                  ? 'تأكيد الخروج الآن'
                  : `انتظر (${emergencyCountdown} ث)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
