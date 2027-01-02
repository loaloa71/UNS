import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Lock,
  Minus,
  MoonStar,
  Plus,
  RotateCcw,
  ShieldAlert,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  playAdhanPreview,
  stopAdhanPreview,
} from '../data/sunnahAndReligion';
import {
  getSelectedMuezzin,
  MUEZZIN_VOICES as GLOBAL_MUEZZIN_VOICES,
  playMuezzinAudioStream,
  stopMuezzinAudioStream,
} from '../data/muezzinAudioData';
import { getOrFetchMushafPage, MushafPageData } from '../utils/quranIndexedDb';
import {
  getCustomAdhanMeta,
  getDownloadedAdhan,
  isCustomAdhanId,
  playCustomAdhanAudio,
  stopCustomAdhanAudio,
} from '../utils/adhanArchiveService';

interface PrayerFocusOverlayProps {
  open: boolean;
  prayerName: string;
  prayerTimeLabel?: string;
  muezzinId?: string;
  initialStage?: FocusStage;
  strictRetreat?: boolean;
  dailyWirdPages?: number;
  onChangeDailyWirdPages?: (pages: number) => void;
  onClose: () => void;
  onComplete: () => void;
}

export type FocusStage = 'adhan' | 'praying' | 'lock';

interface PostPrayerDhikr {
  id: string;
  text: string;
  target: number;
  note?: string;
}

const POST_PRAYER_ADHKAR: PostPrayerDhikr[] = [
  {
    id: 'istighfar',
    text: 'أَسْتَغْفِرُ اللَّهَ',
    target: 3,
    note: 'ثلاث مرات بعد السلام',
  },
  {
    id: 'salam',
    text: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    target: 1,
  },
  {
    id: 'subhan',
    text: 'سُبْحَانَ اللَّهِ',
    target: 33,
  },
  {
    id: 'hamd',
    text: 'الْحَمْدُ لِلَّهِ',
    target: 33,
  },
  {
    id: 'akbar',
    text: 'اللَّهُ أَكْبَرُ',
    target: 33,
  },
  {
    id: 'tahlil',
    text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    target: 1,
    note: 'ختام المئة',
  },
  {
    id: 'kursi',
    text: 'آيَةُ الْكُرْسِيِّ',
    target: 1,
    note: 'سورة البقرة: ٢٥٥',
  },
];

const LAST_PAGE_STORAGE_KEY = 'uns_retreat_last_page_v1';
const WIRD_COUNT_STORAGE_KEY = 'uns_retreat_pages_count_v1';

function readLastPage(): number {
  try {
    const raw = window.localStorage.getItem(LAST_PAGE_STORAGE_KEY);
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0 && num <= 604) return Math.floor(num);
    return 0;
  } catch {
    return 0;
  }
}

function readPagesCount(fallback = 2): number {
  try {
    const raw = window.localStorage.getItem(WIRD_COUNT_STORAGE_KEY);
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 1 && num <= 10) return Math.floor(num);
    return fallback;
  } catch {
    return fallback;
  }
}

const PRAYER_BG_URL = '/src/assets/images/prayer_emerald_bg_1798642497341.jpg';

function formatElapsed(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PrayerFocusOverlay({
  open,
  prayerName,
  prayerTimeLabel,
  muezzinId,
  initialStage = 'adhan',
  strictRetreat = false,
  dailyWirdPages,
  onChangeDailyWirdPages,
  onClose,
  onComplete,
}: PrayerFocusOverlayProps) {
  const [stage, setStage] = useState<FocusStage>(initialStage);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [lastCompletedPage, setLastCompletedPage] = useState<number>(() => readLastPage());
  const [pagesTargetCount, setPagesTargetCount] = useState<number>(() =>
    readPagesCount(dailyWirdPages ? Math.min(10, Math.max(1, dailyWirdPages)) : 2)
  );
  const [donePageNumbers, setDonePageNumbers] = useState<number[]>([]);
  const [expandedPageNum, setExpandedPageNum] = useState<number | null>(null);
  const [pagesData, setPagesData] = useState<Record<number, MushafPageData>>({});
  const [pagesLoading, setPagesLoading] = useState<Record<number, boolean>>({});
  const [pagesError, setPagesError] = useState<Record<number, string>>({});
  const [confirmEmergency, setConfirmEmergency] = useState(false);
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [transitioningToLock, setTransitioningToLock] = useState(false);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const closedManuallyRef = useRef(false);

  const savedMuezzinMeta = useMemo(
    () => (open ? getSelectedMuezzin() : getSelectedMuezzin()),
    [open, muezzinId]
  );

  const selectedVoice = useMemo(
    () =>
      GLOBAL_MUEZZIN_VOICES.find((v) => v.id === muezzinId) ??
      GLOBAL_MUEZZIN_VOICES[0],
    [muezzinId]
  );

  const selectedVoiceDisplayName = useMemo(() => {
    if (isCustomAdhanId(muezzinId)) {
      return getCustomAdhanMeta(muezzinId)?.title || 'صوت أذان مخصّص';
    }
    if (savedMuezzinMeta && (!muezzinId || savedMuezzinMeta.id === muezzinId)) {
      return savedMuezzinMeta.name;
    }
    return selectedVoice.name;
  }, [muezzinId, savedMuezzinMeta, selectedVoice.name]);

  const selectedAudioUrl = useMemo(() => {
    if (savedMuezzinMeta && (!muezzinId || savedMuezzinMeta.id === muezzinId)) {
      return savedMuezzinMeta.audioUrl;
    }
    return selectedVoice.audioUrl;
  }, [muezzinId, savedMuezzinMeta, selectedVoice.audioUrl]);

  const stopAllAdhan = () => {
    stopMuezzinAudioStream();
    stopCustomAdhanAudio();
    stopAdhanPreview();
  };

  const playSelectedAdhan = (onDone: () => void) => {
    stopAllAdhan();
    if (isCustomAdhanId(muezzinId) && muezzinId) {
      void getDownloadedAdhan(muezzinId).then((record) => {
        if (closedManuallyRef.current) return;
        if (record?.blob) {
          playCustomAdhanAudio(
            { blob: record.blob },
            {
              onEnded: onDone,
              onError: () => {
                if (!closedManuallyRef.current) {
                  playAdhanPreview(selectedVoice.previewFreqs, onDone);
                }
              },
            }
          );
        } else {
          playAdhanPreview(selectedVoice.previewFreqs, onDone);
        }
      });
      return;
    }

    const isRepoVoice = (muezzinId || '').startsWith('repo:');
    void playMuezzinAudioStream(
      {
        id: muezzinId || selectedVoice.id,
        audioUrl: selectedAudioUrl,
        searchKeyword: isRepoVoice ? undefined : selectedVoice.searchKeyword,
        allowArchiveFallback: !isRepoVoice,
      },
      {
        onPlaying: () => {
          if (!closedManuallyRef.current) {
            setAdhanPlaying(true);
          }
        },
        onEnded: () => {
          if (!closedManuallyRef.current) {
            onDone();
          }
        },
        onError: () => {
          if (!closedManuallyRef.current) {
            // Soft built-in fallback only if remote MP3 fails
            playAdhanPreview(selectedVoice.previewFreqs, onDone);
          }
        },
      }
    );
  };

  // Unused auto-advance retained as no-op helper reference removed cleanly
  const clearAutoAdvance = () => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  // Consecutive Mushaf pages assigned for this prayer session
  const sessionPageNumbers = useMemo(() => {
    const startBase = lastCompletedPage >= 604 ? 0 : lastCompletedPage;
    return Array.from({ length: pagesTargetCount }, (_, i) => {
      const p = ((startBase + i) % 604) + 1;
      return p;
    });
  }, [lastCompletedPage, pagesTargetCount]);

  // Reset state whenever opened freshly
  useEffect(() => {
    closedManuallyRef.current = false;
    clearAutoAdvance();
    if (open) {
      const freshLast = readLastPage();
      setLastCompletedPage(freshLast);
      setStage(initialStage);
      setElapsedSec(0);
      setCounts({});
      setDonePageNumbers([]);
      setConfirmEmergency(false);
      setTransitioningToLock(false);
      const firstPage = ((freshLast >= 604 ? 0 : freshLast) % 604) + 1;
      setExpandedPageNum(firstPage);
      if (initialStage === 'adhan') {
        setAdhanPlaying(true);
        playSelectedAdhan(() => {
          setAdhanPlaying(false);
          // When Adhan finishes naturally, keep screen open indefinitely as requested
        });
      }
    } else {
      stopAllAdhan();
      setAdhanPlaying(false);
      setTransitioningToLock(false);
    }
    return () => {
      clearAutoAdvance();
      stopAllAdhan();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialStage, muezzinId]);

  // Auto-load actual Quran pages text from IndexedDB / local cache / API
  useEffect(() => {
    if (!open || stage !== 'lock') return;
    let cancelled = false;
    for (const pageNum of sessionPageNumbers) {
      if (pagesData[pageNum] || pagesLoading[pageNum]) continue;
      setPagesLoading((prev) => ({ ...prev, [pageNum]: true }));
      setPagesError((prev) => {
        const next = { ...prev };
        delete next[pageNum];
        return next;
      });
      void getOrFetchMushafPage(pageNum)
        .then((data) => {
          if (!cancelled) {
            setPagesData((prev) => ({ ...prev, [pageNum]: data }));
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPagesError((prev) => ({
              ...prev,
              [pageNum]: 'تعذر تحميل نص الصفحة بدون إنترنت. يمكنك تنزيل المصحف الكامل من تبويب المصحف.',
            }));
          }
        })
        .finally(() => {
          if (!cancelled) {
            setPagesLoading((prev) => ({ ...prev, [pageNum]: false }));
          }
        });
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, stage, sessionPageNumbers.join(',')]);

  // Timer during praying stage
  useEffect(() => {
    if (!open || stage !== 'praying') return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, stage]);

  if (!open) return null;

  const totalAdhkarTarget = POST_PRAYER_ADHKAR.reduce(
    (sum, item) => sum + item.target,
    0
  );
  const totalAdhkarDone = POST_PRAYER_ADHKAR.reduce(
    (sum, item) => sum + Math.min(counts[item.id] ?? 0, item.target),
    0
  );
  const pagesDoneCount = sessionPageNumbers.filter((p) =>
    donePageNumbers.includes(p)
  ).length;
  const totalTargetAll = totalAdhkarTarget + sessionPageNumbers.length;
  const totalDoneAll = totalAdhkarDone + pagesDoneCount;
  const remainingCount = Math.max(0, totalTargetAll - totalDoneAll);
  const progressPercent = Math.round((totalDoneAll / totalTargetAll) * 100);
  const allComplete = remainingCount === 0;

  const handleTapDhikr = (item: PostPrayerDhikr, step = 1) => {
    setCounts((prev) => {
      const current = prev[item.id] ?? 0;
      if (current >= item.target) return prev;
      return { ...prev, [item.id]: Math.min(item.target, current + step) };
    });
  };

  const handleAdjustPagesCount = (delta: number) => {
    setPagesTargetCount((prev) => {
      const next = Math.min(10, Math.max(1, prev + delta));
      try {
        window.localStorage.setItem(WIRD_COUNT_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      onChangeDailyWirdPages?.(next);
      return next;
    });
  };

  const handleTogglePageDone = (pageNum: number) => {
    setDonePageNumbers((prev) => {
      const isDone = prev.includes(pageNum);
      if (isDone) {
        return prev.filter((p) => p !== pageNum);
      }
      const next = [...prev, pageNum];
      // Auto-expand next unread page inside the reader
      const nextUnread = sessionPageNumbers.find((p) => !next.includes(p));
      if (nextUnread) {
        setExpandedPageNum(nextUnread);
      }
      return next;
    });
  };

  const handleFinishRetreat = () => {
    // Persist the last page completed so the next prayer continues sequentially
    const finalPage = sessionPageNumbers[sessionPageNumbers.length - 1];
    if (finalPage) {
      const nextSaved = finalPage >= 604 ? 0 : finalPage;
      try {
        window.localStorage.setItem(LAST_PAGE_STORAGE_KEY, String(nextSaved));
      } catch {
        // ignore
      }
      setLastCompletedPage(nextSaved);
    }
    onComplete();
  };

  const handleResetProgress = () => {
    setCounts({});
    setDonePageNumbers([]);
  };

  const renderEmergencyControl = (lightOnDark: boolean) => {
    if (confirmEmergency) {
      return (
        <div
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold shadow-sm ${
            lightOnDark
              ? 'bg-[#1f4238] text-white ring-1 ring-white/20'
              : 'bg-[#fdeceb] text-[#8d241b] ring-1 ring-[#f2c1bc]'
          }`}
        >
          <span>خروج؟</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#c93b2f] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#ad2e24]"
          >
            نعم
          </button>
          <button
            type="button"
            onClick={() => setConfirmEmergency(false)}
            className={`rounded-md px-1.5 py-0.5 text-[10px] ${
              lightOnDark
                ? 'bg-white/15 text-white hover:bg-white/25'
                : 'bg-white text-[#566b63] hover:bg-[#f2f6f4]'
            }`}
          >
            إلغاء
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setConfirmEmergency(true)}
        aria-label="زر طوارئ للخروج"
        className={`flex h-8 items-center gap-1 rounded-xl px-2.5 text-[10.5px] font-medium transition-colors ${
          lightOnDark
            ? 'bg-white/10 text-white/65 hover:bg-white/20 hover:text-white'
            : 'bg-[#f3f6f4] text-[#7a8b84] hover:bg-[#fdeceb] hover:text-[#a02c22]'
        }`}
      >
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        <span>طوارئ</span>
      </button>
    );
  };

  /* ───── STAGE 1: ADHAN ARRIVAL ───── */
  if (stage === 'adhan') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="وقت الأذان"
        className="safe-area-overlay absolute inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#0a3c2e] text-white"
      >
        <img
          src={PRAYER_BG_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-luminosity"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06281f]/90 via-[#0d4f3c]/88 to-[#072b20]/96"
        />

        {/* Subtle Top Bar */}
        <div className="relative flex items-center justify-between px-5 pt-5">
          <span className="max-w-[75%] truncate text-xs font-medium text-[#f2dfaa]">
            الأذان · بصوت {selectedVoiceDisplayName}
          </span>
          {!strictRetreat ? (
            <button
              type="button"
              onClick={() => {
                closedManuallyRef.current = true;
                clearAutoAdvance();
                stopAllAdhan();
                setAdhanPlaying(false);
                setTransitioningToLock(false);
                onClose();
              }}
              aria-label="إغلاق المعاينة"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/80 transition-colors hover:bg-white/20"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-bold text-[#f3dc9a]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>تسلسل الخلوة مفعّل</span>
            </span>
          )}
        </div>

        {/* Center Call */}
        <div className="relative flex flex-col items-center px-6 text-center">
          <div className="relative flex h-28 w-28 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-[#e4c678]/35 animate-pulse"
            />
            <span
              aria-hidden="true"
              className="absolute inset-3 rounded-full border border-[#e4c678]/50 bg-[#e4c678]/10"
            />
            <MoonStar
              className="relative h-11 w-11 text-[#f3dc9a]"
              aria-hidden="true"
            />
          </div>

          <p className="mt-6 text-sm font-medium text-[#d4eae2]">
            حان الآن موعد
          </p>
          <h2 className="mt-1 font-quran text-4xl font-bold text-white">
            {prayerName}
          </h2>
          {prayerTimeLabel && (
            <p className="mt-1.5 inline-flex items-center rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold tabular-nums text-[#f3dc9a]">
              الوقت: {prayerTimeLabel}
            </p>
          )}

          {/* Post-Adhan Dua */}
          <div className="mt-4 max-w-[320px] rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
            <p className="text-[10.5px] font-bold text-[#f3dc9a]">
              دعاء ما بعد الأذان
            </p>
            <p
              dir="rtl"
              className="mt-1 font-quran text-[14.5px] leading-[1.85] text-white/95"
            >
              «اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ»
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (adhanPlaying) {
                stopAllAdhan();
                setAdhanPlaying(false);
              } else {
                clearAutoAdvance();
                setTransitioningToLock(false);
                setAdhanPlaying(true);
                playSelectedAdhan(() => {
                  setAdhanPlaying(false);
                });
              }
            }}
            className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-[#e4c678] px-4 py-2 text-xs font-bold text-[#0b382b] shadow-sm transition-transform active:scale-95"
          >
            {adhanPlaying ? (
              <>
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                <span>إيقاف صوت الأذان</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>إعادة تشغيل الأذان</span>
              </>
            )}
          </button>
        </div>

        {/* Bottom Primary Actions */}
        <div className="relative space-y-2 px-5 pb-8 pt-4">
          <button
            type="button"
            onClick={() => {
              clearAutoAdvance();
              stopAllAdhan();
              setAdhanPlaying(false);
              setTransitioningToLock(false);
              setStage('lock');
            }}
            className="flex h-13 w-full items-center justify-center rounded-2xl bg-[#d4ab48] text-sm font-bold text-[#0b382b] shadow-[0_12px_28px_-10px_rgba(212,171,72,0.55)] transition-transform hover:bg-[#e0b857] active:scale-[0.98]"
          >
            الانتقال مباشرة لأذكار ما بعد الصلاة والورد
          </button>
          <button
            type="button"
            onClick={() => {
              clearAutoAdvance();
              stopAllAdhan();
              setAdhanPlaying(false);
              setTransitioningToLock(false);
              setElapsedSec(0);
              setStage('praying');
            }}
            className="flex h-11 w-full items-center justify-center rounded-2xl bg-white/12 text-xs font-bold text-white ring-1 ring-white/20 transition-colors hover:bg-white/20"
          >
            بدأت الصلاة (مؤقّت السكينة)
          </button>
          <p className="text-center text-[10.5px] text-white/65">
            تبقى شاشة الأذان مفتوحة حتى تختار بنفسك أحد الزرّين أعلاه
          </p>
        </div>
      </div>
    );
  }

  /* ───── STAGE 2: PRAYING (CALM TIMER) ───── */
  if (stage === 'praying') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="أثناء الصلاة"
        className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#06261d] text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(20,108,83,0.42),rgba(6,38,29,0.98)_70%)]"
        />

        {/* Quiet Top Bar */}
        <div className="relative flex items-center justify-between px-5 pt-5">
          <span className="text-xs font-medium text-[#b9d9cd]">
            وضع الخشوع · {prayerName}
          </span>
          {renderEmergencyControl(true)}
        </div>

        {/* Serene Timer Ring */}
        <div className="relative flex flex-col items-center px-6 text-center">
          <div className="relative flex h-56 w-56 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-white/10"
            />
            <span
              aria-hidden="true"
              className="absolute inset-3.5 rounded-full border border-[#e4c678]/25"
            />
            <span
              aria-hidden="true"
              className="absolute inset-7 rounded-full bg-white/[0.04] backdrop-blur-sm"
            />
            <div className="relative flex flex-col items-center">
              <span className="text-[11px] font-medium text-[#cfe6dc]">
                مدة الصلاة
              </span>
              <span className="mt-1 font-sans text-5xl font-bold tracking-wider text-white tabular-nums">
                {formatElapsed(elapsedSec)}
              </span>
              <span className="mt-2 text-[11px] text-[#f2dfaa]/85">
                أنت الآن بين يدي الله
              </span>
            </div>
          </div>

          <p className="mt-6 max-w-[270px] text-xs leading-relaxed text-white/70">
            خُذ وقتك وطمأنينتك في الركوع والسجود، ثم اضغط الزر أدناه عند
            التسليم.
          </p>
        </div>

        {/* Large Finish Button */}
        <div className="relative px-5 pb-8 pt-4">
          <button
            type="button"
            onClick={() => {
              setConfirmEmergency(false);
              setStage('lock');
            }}
            className="keep-light flex h-16 w-full items-center justify-center rounded-2xl bg-white text-lg font-bold text-[#0d4f3c] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.45)] transition-transform hover:bg-[#f1f7f4] active:scale-[0.98]"
          >
            أنهيت الصلاة
          </button>
          <p className="mt-2.5 text-center text-[11px] text-white/55">
            سيبدأ فوراً وضع القفل الإجباري لأذكار ما بعد الصلاة
          </p>
        </div>
      </div>
    );
  }

  /* ───── STAGE 3: MANDATORY LOCK MODE ───── */
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="وضع القفل الإجباري لأذكار ما بعد الصلاة"
      className="absolute inset-0 z-50 flex flex-col overflow-hidden bg-[#f5f8f6] text-[#172621]"
    >
      {/* Locked Header */}
      <header className="shrink-0 bg-[#0d4f3c] px-4 pb-4 pt-4 text-white shadow-[0_8px_24px_-12px_rgba(13,79,60,0.45)]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f3dc9a]">
              {allComplete ? (
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {allComplete
                  ? 'تم فتح القفل بنجاح'
                  : strictRetreat
                    ? 'وضع الخلوة والقفل بعد الصلاة نشط'
                    : 'وضع القفل الإجباري نشط'}
              </span>
            </div>
            <h2 className="mt-1 text-base font-bold">
              أذكار ما بعد الصلاة والورد اليومي
            </h2>
            <p className="mt-0.5 text-[11px] text-[#cfe5dc] tabular-nums">
              {prayerName}
              {!strictRetreat && ` · مدة الصلاة ${formatElapsed(elapsedSec)}`} ·{' '}
              {allComplete ? 'مكتمل بالكامل' : `متبقٍ ${remainingCount}`}
            </p>
          </div>

          {!strictRetreat && (
            <div className="shrink-0">{renderEmergencyControl(true)}</div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-[#d9ece4] tabular-nums">
            <span>التقدّم الإجمالي</span>
            <span className="font-bold text-[#f3dc9a]">{progressPercent}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#e4c678] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </header>

      {/* Scrollable Adhkar + Quran Wird List */}
      <div className="mobile-scroll flex-1 space-y-3 overflow-y-auto px-4 pb-6 pt-4">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-bold text-[#0d4f3c]">
            1. أذكار ما بعد الصلاة ({totalAdhkarDone}/{totalAdhkarTarget})
          </h3>
          {totalDoneAll > 0 && !allComplete && (
            <button
              type="button"
              onClick={handleResetProgress}
              className="flex items-center gap-1 text-[11px] font-medium text-[#6a7f77] hover:text-[#0d4f3c]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>تصفير</span>
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {POST_PRAYER_ADHKAR.map((item) => {
            const current = Math.min(counts[item.id] ?? 0, item.target);
            const done = current >= item.target;
            const pct = Math.round((current / item.target) * 100);

            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-2xl transition-colors ${
                  done
                    ? 'bg-[#eaf5f0] ring-1 ring-[#b8dfd0]'
                    : 'bg-white shadow-sm ring-1 ring-[#e3ece8]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleTapDhikr(item, 1)}
                  disabled={done}
                  className="block w-full px-3.5 py-3 text-right disabled:cursor-default"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p
                        dir="rtl"
                        className={`font-quran text-[19px] leading-[1.75] ${
                          done ? 'text-[#146c53]' : 'text-[#172621]'
                        }`}
                      >
                        {item.text}
                      </p>
                      {item.note && (
                        <p className="mt-0.5 text-[11px] text-[#6a7f77]">
                          {item.note}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col items-center gap-1">
                      <span
                        className={`flex h-11 min-w-[44px] items-center justify-center rounded-xl px-2 text-xs font-bold tabular-nums ${
                          done
                            ? 'bg-[#146c53] text-white'
                            : 'bg-[#f1f6f4] text-[#0d4f3c]'
                        }`}
                      >
                        {done ? (
                          <Check className="h-4.5 w-4.5" aria-hidden="true" />
                        ) : (
                          `${current}/${item.target}`
                        )}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Thin progress line + quick +10 helper for 33-count dhikr */}
                {!done && (
                  <div className="flex items-center justify-between gap-2 border-t border-[#f0f4f2] px-3.5 py-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e9f0ed]">
                      <div
                        className="h-full rounded-full bg-[#146c53] transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.target >= 10 && item.target - current > 1 && (
                        <button
                          type="button"
                          onClick={() => handleTapDhikr(item, 11)}
                          className="rounded-lg bg-[#faf4e4] px-2.5 py-1 text-[10.5px] font-bold text-[#8c6a1c] hover:bg-[#f2e7c8] whitespace-nowrap"
                        >
                          +11
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTapDhikr(item, 1)}
                        className="rounded-lg bg-[#e9f3ef] px-2.5 py-1 text-[10.5px] font-bold text-[#0d4f3c] hover:bg-[#d5ebe2] whitespace-nowrap"
                      >
                        تسبيح +1
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Quran Wird Section with Live Sequential Mushaf Pages Reader */}
        <div className="pt-2">
          <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
            <h3 className="text-xs font-bold text-[#0d4f3c]">
              2. ورد القرآن بعد الصلاة ({pagesDoneCount}/{sessionPageNumbers.length})
            </h3>
            <div className="flex items-center gap-1 rounded-xl bg-white px-1.5 py-1 ring-1 ring-[#e2ebe7]">
              <button
                type="button"
                aria-label="إنقاص عدد الصفحات"
                onClick={() => handleAdjustPagesCount(-1)}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#eef6f2] text-[#0d4f3c] hover:bg-[#d5ebe2]"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-[48px] text-center text-[10.5px] font-bold tabular-nums text-[#0d4f3c]">
                {pagesTargetCount} {pagesTargetCount === 1 ? 'صفحة' : pagesTargetCount === 2 ? 'صفحتان' : 'صفحات'}
              </span>
              <button
                type="button"
                aria-label="زيادة عدد الصفحات"
                onClick={() => handleAdjustPagesCount(1)}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#eef6f2] text-[#0d4f3c] hover:bg-[#d5ebe2]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#fcf9f0] px-3.5 py-2.5 ring-1 ring-[#eadcb6]">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f3e6c2] text-[#8c6a1c]">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-[11px] leading-relaxed text-[#5e4714]">
                تبدأ من الصفحة{' '}
                <strong className="tabular-nums">{sessionPageNumbers[0]}</strong>{' '}
                إلى{' '}
                <strong className="tabular-nums">
                  {sessionPageNumbers[sessionPageNumbers.length - 1]}
                </strong>{' '}
                — يُحفظ موضعك تلقائياً للصلاة القادمة.
              </p>
            </div>

            {sessionPageNumbers.map((pageNum) => {
              const isDone = donePageNumbers.includes(pageNum);
              const isExpanded = expandedPageNum === pageNum;
              const pageContent = pagesData[pageNum];
              const isLoading = Boolean(pagesLoading[pageNum]);
              const errMsg = pagesError[pageNum];

              // Group consecutive ayahs by Surah so each new Surah displays its banner
              const surahGroups: Array<{
                surahName: string;
                surahNumber: number;
                ayahs: typeof pageContent.ayahs;
              }> = [];
              if (pageContent) {
                for (const ayah of pageContent.ayahs) {
                  const last = surahGroups[surahGroups.length - 1];
                  if (!last || last.surahNumber !== ayah.surahNumber) {
                    surahGroups.push({
                      surahName: ayah.surahName,
                      surahNumber: ayah.surahNumber,
                      ayahs: [ayah],
                    });
                  } else {
                    last.ayahs.push(ayah);
                  }
                }
              }

              return (
                <div
                  key={pageNum}
                  className={`overflow-hidden rounded-2xl transition-colors ${
                    isDone
                      ? 'bg-[#eaf5f0] ring-1 ring-[#b8dfd0]'
                      : 'bg-[#fffdf7] shadow-sm ring-1 ring-[#e6d6aa]'
                  }`}
                >
                  {/* Page Accordion Header */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPageNum((curr) => (curr === pageNum ? null : pageNum))
                    }
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-right"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold tabular-nums ${
                          isDone
                            ? 'bg-[#146c53] text-white'
                            : 'bg-[#f3e6c2] text-[#5e4714]'
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : pageNum}
                      </span>
                      <div className="text-right">
                        <p className="text-xs font-bold text-[#172621]">
                          صفحة {pageNum}
                          {pageContent?.juz ? ` · الجزء ${pageContent.juz}` : ''}
                        </p>
                        {pageContent?.ayahs[0]?.surahName && (
                          <p className="text-[10px] text-[#6a7f77]">
                            {pageContent.ayahs[0].surahName}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                          isDone
                            ? 'bg-[#146c53]/15 text-[#0d4f3c]'
                            : 'bg-[#faf4e4] text-[#8c6a1c]'
                        }`}
                      >
                        {isDone ? 'مقروءة' : 'اقرأ الآن'}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#6a7f77] transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {/* Actual Mushaf Page Text inside Retreat Screen */}
                  {isExpanded && (
                    <div className="border-t border-[#efe6d0] px-3.5 pb-3.5 pt-3">
                      {isLoading && (
                        <div className="flex items-center justify-center gap-2 py-8 text-xs font-medium text-[#566b63]">
                          <Loader2 className="h-4 w-4 animate-spin text-[#146c53]" />
                          <span>جارٍ فتح صفحة {pageNum} من المصحف...</span>
                        </div>
                      )}

                      {!isLoading && errMsg && (
                        <div className="rounded-xl bg-[#fdeceb] px-3 py-3 text-center text-[11px] text-[#8d241b]">
                          {errMsg}
                        </div>
                      )}

                      {!isLoading && pageContent && (
                        <div className="space-y-3">
                          {surahGroups.map((group) => (
                            <div key={`${pageNum}-${group.surahNumber}`}>
                              <div className="mb-2 rounded-xl bg-[#f3e6c2]/75 px-3 py-1.5 text-center font-quran text-sm font-bold text-[#0d4f3c]">
                                {group.surahName}
                              </div>
                              <p
                                dir="rtl"
                                className="font-uthmani text-justify text-[19px] leading-[2.25] text-[#172621]"
                              >
                                {group.ayahs.map((ayah) => (
                                  <span key={`${ayah.surahNumber}-${ayah.numberInSurah}`}>
                                    {ayah.text}{' '}
                                    <span className="mx-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full border border-[#c49a3a]/60 bg-[#faf4e4] px-1 font-sans text-[10px] font-bold tabular-nums text-[#7d5d14]">
                                      {ayah.numberInSurah}
                                    </span>{' '}
                                  </span>
                                ))}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleTogglePageDone(pageNum)}
                        className={`mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold transition-colors ${
                          isDone
                            ? 'bg-[#e6f5ee] text-[#0d4f3c] ring-1 ring-[#146c53]/30'
                            : 'bg-[#146c53] text-white shadow-sm hover:bg-[#0f5a44]'
                        }`}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isDone
                            ? `تمت قراءة صفحة ${pageNum} (تراجع)`
                            : `أتممت قراءة صفحة ${pageNum}`}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Lock Footer — Exit button ONLY appears once 100% complete */}
      <footer className="shrink-0 border-t border-[#e1ebe6] bg-white px-4 pb-6 pt-3.5 shadow-[0_-8px_22px_-12px_rgba(13,79,60,0.16)]">
        {allComplete ? (
          <div className="space-y-2.5">
            <p className="flex items-center justify-center gap-1.5 text-center text-xs font-bold text-[#146c53]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>تقبّل الله طاعتك! أتممت الأذكار وورد القرآن</span>
            </p>
            <button
              type="button"
              onClick={handleFinishRetreat}
              className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#146c53] text-sm font-bold text-white shadow-[0_10px_24px_-10px_rgba(20,108,83,0.5)] transition-colors hover:bg-[#0f5a44] active:scale-[0.98]"
            >
              <Unlock className="h-4 w-4" aria-hidden="true" />
              <span>أتممت وردي</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#f1f6f3] px-3.5 py-3 text-xs text-[#475e56]">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-[#8c6a1c]" aria-hidden="true" />
              <span className="font-semibold">
                لا يمكن العودة للرئيسية قبل إنهاء عداد التسبيح والورد
              </span>
            </div>
            <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#0d4f3c] tabular-nums">
              متبقٍ {remainingCount}
            </span>
          </div>
        )}
      </footer>
    </div>
  );
}
