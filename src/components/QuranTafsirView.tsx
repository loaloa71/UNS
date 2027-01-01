import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  GitCompareArrows,
  GraduationCap,
  Headphones,
  Languages,
  Mic,
  MicOff,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Timer,
  Type,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { FullOfflineMushafModal } from './FullOfflineMushafModal';
import { SurahItem } from '../types';
import { VERSE_TRANSLATIONS } from '../data/i18n';
import { renderTajweedText } from '../utils/tajweedHighlighter';
import { findMutashabihatForVerse } from '../data/mutashabihatData';
import {
  MutashabihatComparisonCard,
  MutashabihatView,
} from './MutashabihatView';
import { ARABIC_FONT_OPTIONS, ArabicFontId } from './FontCustomizationSection';

export type MushafMode =
  | 'read'
  | 'tajweed'
  | 'teacher'
  | 'tasmee'
  | 'mutashabihat';

interface MushafModeCardMeta {
  id: MushafMode;
  title: string;
  subtitle: string;
  accentBg: string;
  accentText: string;
  badgeText?: string;
}

const MUSHAF_MODES: MushafModeCardMeta[] = [
  {
    id: 'read',
    title: 'المصحف المقروء',
    subtitle: 'قراءة هادئة مع التفسير الفوري عند الضغط على الآية وتغيير نوع وحجم الخط',
    accentBg: 'bg-[#e9f3ef]',
    accentText: 'text-[#0d4f3c]',
  },
  {
    id: 'tajweed',
    title: 'مصحف التجويد الملون',
    subtitle: 'تلوين حروف الإدغام والإخفاء والقلقلة والمد مع دليل ألوان مبسّط',
    accentBg: 'bg-[#e6f5ee]',
    accentText: 'text-[#146c53]',
  },
  {
    id: 'teacher',
    title: 'المصحف المعلم (للتحفيظ والترديد)',
    subtitle: 'تكرار الآيات خلف الحصري أو المنشاوي مع فترة صمت للترديد',
    accentBg: 'bg-[#edf5f2]',
    accentText: 'text-[#0d4f3c]',
    badgeText: 'للتحفيظ',
  },
  {
    id: 'tasmee',
    title: 'مصحف التسميع الذكي (اختبر حفظك)',
    subtitle: 'إخفاء الآيات واستخدام الميكروفون لاختبار الحفظ وتنبيه الأخطاء',
    accentBg: 'bg-[#fef5db]',
    accentText: 'text-[#8f6208]',
    badgeText: 'تفاعلي',
  },
  {
    id: 'mutashabihat',
    title: 'متشابهات القرآن',
    subtitle: 'مقارنة الآيات المتشابهة لفظياً وتلوين الكلمات المختلفة لتثبيت الحفظ',
    accentBg: 'bg-[#fdeceb]',
    accentText: 'text-[#b42318]',
  },
];

function ModeIcon({
  mode,
  className = 'h-5 w-5',
}: {
  mode: MushafMode;
  className?: string;
}) {
  switch (mode) {
    case 'read':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'tajweed':
      return <Palette className={className} aria-hidden="true" />;
    case 'teacher':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'tasmee':
      return <Mic className={className} aria-hidden="true" />;
    case 'mutashabihat':
      return <GitCompareArrows className={className} aria-hidden="true" />;
  }
}

interface QuranTafsirViewProps {
  surahs: SurahItem[];
  bookmarkedSurahIds: string[];
  bookmarkedVerses: string[]; // format: "${surahId}:${verseNumber}"
  onToggleBookmark: (surahId: string) => void;
  onToggleVerseBookmark: (surahId: string, verseNumber: number) => void;
  onNotify?: (msg: string) => void;
  showTranslationsByDefault?: boolean;
  arabicFontId?: ArabicFontId;
  onChangeArabicFont?: (id: ArabicFontId) => void;
  dailyWirdPages?: number;
  onChangeDailyWirdPages?: (pages: number) => void;
}

const VERSE_RECITERS = [
  { id: 'afasy', label: 'العفاسي', folder: 'Alafasy_128kbps' },
  { id: 'minshawi', label: 'المنشاوي', folder: 'Minshawy_Murattal_128kbps' },
  { id: 'husary', label: 'الحصري', folder: 'Husary_128kbps' },
] as const;

const TEACHER_RECITERS = [
  {
    id: 'husary_teacher',
    label: 'الشيخ الحصري المعلم',
    shortLabel: 'الحصري المعلم',
    folder: 'Husary_Muallim_128kbps',
  },
  {
    id: 'minshawi_teacher',
    label: 'الشيخ المنشاوي المعلم',
    shortLabel: 'المنشاوي المعلم',
    folder: 'Minshawy_Teacher_128kbps',
  },
] as const;

type RepeatSetting = 1 | 3 | 5 | 'loop';
const REPEAT_OPTIONS: { value: RepeatSetting; label: string }[] = [
  { value: 1, label: '1' },
  { value: 3, label: '3' },
  { value: 5, label: '5' },
  { value: 'loop', label: 'مستمر' },
];

export function QuranTafsirView({
  surahs,
  bookmarkedSurahIds,
  bookmarkedVerses,
  onToggleBookmark,
  onToggleVerseBookmark,
  onNotify,
  showTranslationsByDefault = false,
  arabicFontId = 'naskh',
  onChangeArabicFont,
  dailyWirdPages = 4,
  onChangeDailyWirdPages,
}: QuranTafsirViewProps) {
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  // Step 1: Choose mode first (null => shows 6 mode cards)
  const [selectedMode, setSelectedMode] = useState<MushafMode | null>(null);
  // Step 2: Choose Surah (null => shows Surah list for selectedMode)
  const [selectedSurahId, setSelectedSurahId] = useState<string | null>(null);
  // Optional view of all Mutashabihat directory when in mutashabihat Surah list
  const [showAllMutashabihat, setShowAllMutashabihat] = useState(false);

  const [fontSize, setFontSize] = useState<number>(23);

  // Verse interaction state
  const [selectedVerseNumber, setSelectedVerseNumber] = useState<number | null>(
    null
  );
  const [tafsirOpenVerse, setTafsirOpenVerse] = useState<number | null>(null);
  const [mutashabihatOpenVerse, setMutashabihatOpenVerse] = useState<
    number | null
  >(null);
  const [translatedVerses, setTranslatedVerses] = useState<string[]>([]);

  // Mode-specific toggles
  const [tajweedActive, setTajweedActive] = useState(true);
  const [readSyncBarOpen, setReadSyncBarOpen] = useState(false);
  const [fontPickerOpen, setFontPickerOpen] = useState(false);
  const [mutashabihatOnlyDiffVerses, setMutashabihatOnlyDiffVerses] =
    useState(false);

  // Recitation Test (مصحف التسميع الذكي) state
  const [isListening, setIsListening] = useState(false);
  const [tasmeeCursor, setTasmeeCursor] = useState<{
    verseIdx: number;
    wordIdx: number;
  }>({ verseIdx: 0, wordIdx: 0 });
  const [flaggedWords, setFlaggedWords] = useState<string[]>([]);

  // Teacher Mushaf (المصحف المعلم للتحفيظ والترديد) state
  const [teacherReciterId, setTeacherReciterId] =
    useState<string>('husary_teacher');
  const [rangeStartIdx, setRangeStartIdx] = useState<number>(0);
  const [rangeEndIdx, setRangeEndIdx] = useState<number>(0);
  const [repeatCount, setRepeatCount] = useState<RepeatSetting>(3);
  const [currentRepeatNum, setCurrentRepeatNum] = useState<number>(1);
  const [pauseToRepeat, setPauseToRepeat] = useState<boolean>(true);
  const [pauseDurationSec, setPauseDurationSec] = useState<number>(4);
  const [repeatCountdown, setRepeatCountdown] = useState<number | null>(null);

  // Synchronized audio recitation state
  const [reciterId, setReciterId] = useState<string>('afasy');
  const [isReciting, setIsReciting] = useState(false);
  const [activeRecitingVerseIdx, setActiveRecitingVerseIdx] = useState<
    number | null
  >(null);
  const [fallbackSyncMode, setFallbackSyncMode] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const verseRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const selectedSurah = surahs.find((s) => s.id === selectedSurahId) ?? null;
  const activeModeMeta =
    MUSHAF_MODES.find((m) => m.id === selectedMode) ?? null;
  const activeReciter =
    VERSE_RECITERS.find((r) => r.id === reciterId) ?? VERSE_RECITERS[0];
  const activeTeacher =
    TEACHER_RECITERS.find((r) => r.id === teacherReciterId) ??
    TEACHER_RECITERS[0];

  const isTeacherMode = selectedMode === 'teacher';
  const isTasmeeMode = selectedMode === 'tasmee';
  const isTajweedMode = selectedMode === 'tajweed';
  const isMutashabihatMode = selectedMode === 'mutashabihat';

  const stopRecitation = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    setIsReciting(false);
    setFallbackSyncMode(false);
    setRepeatCountdown(null);
  };

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Reset per-Surah state when opening a Surah
  useEffect(() => {
    if (!selectedSurah) return;
    setRangeStartIdx(0);
    setRangeEndIdx(Math.max(0, selectedSurah.verses.length - 1));
    setCurrentRepeatNum(1);
    setRepeatCountdown(null);
    setSelectedVerseNumber(null);
    setTafsirOpenVerse(null);
    setMutashabihatOpenVerse(null);
    setIsListening(false);
    setTasmeeCursor({ verseIdx: 0, wordIdx: 0 });
    setFlaggedWords([]);
    setTajweedActive(true);
    setReadSyncBarOpen(false);
    setFontPickerOpen(false);
    setMutashabihatOnlyDiffVerses(false);
  }, [selectedSurahId, selectedSurah]);

  // Smooth auto-scroll to active verse during audio playback
  useEffect(() => {
    if (!selectedSurah || activeRecitingVerseIdx === null) return;
    const verseObj = selectedSurah.verses[activeRecitingVerseIdx];
    if (!verseObj) return;
    const el = verseRefs.current[verseObj.number];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeRecitingVerseIdx, selectedSurah]);

  const playVerseAtIndex = (
    surah: SurahItem,
    idx: number,
    chosenFolder?: string
  ) => {
    const verse = surah.verses[idx];
    if (!verse) {
      stopRecitation();
      setActiveRecitingVerseIdx(null);
      return;
    }

    setActiveRecitingVerseIdx(idx);
    setIsReciting(true);
    setFallbackSyncMode(false);
    setRepeatCountdown(null);

    const audio = audioRef.current;
    const folder =
      chosenFolder ??
      (isTeacherMode ? activeTeacher.folder : activeReciter.folder);
    const sss = String(surah.number).padStart(3, '0');
    const aaa = String(verse.number).padStart(3, '0');
    const url = `https://everyayah.com/data/${folder}/${sss}${aaa}.mp3`;

    if (audio) {
      audio.src = url;
      const promise = audio.play();
      if (promise !== undefined) {
        promise.catch(() => {
          setFallbackSyncMode(true);
        });
      }
    } else {
      setFallbackSyncMode(true);
    }
  };

  const advanceAfterVerse = () => {
    if (!selectedSurah || activeRecitingVerseIdx === null) return;

    const proceedToNext = () => {
      if (isTeacherMode) {
        const shouldRepeatSame =
          repeatCount === 'loop' || currentRepeatNum < repeatCount;
        if (shouldRepeatSame) {
          setCurrentRepeatNum((r) => r + 1);
          playVerseAtIndex(
            selectedSurah,
            activeRecitingVerseIdx,
            activeTeacher.folder
          );
          return;
        }
        const safeEnd = Math.min(rangeEndIdx, selectedSurah.verses.length - 1);
        if (activeRecitingVerseIdx + 1 <= safeEnd) {
          setCurrentRepeatNum(1);
          playVerseAtIndex(
            selectedSurah,
            activeRecitingVerseIdx + 1,
            activeTeacher.folder
          );
          return;
        }
        stopRecitation();
        setCurrentRepeatNum(1);
        onNotify?.('بارك الله فيك! أتممت مقطع الحفظ المحدد');
        return;
      }

      if (activeRecitingVerseIdx + 1 < selectedSurah.verses.length) {
        playVerseAtIndex(selectedSurah, activeRecitingVerseIdx + 1);
      } else {
        stopRecitation();
        setActiveRecitingVerseIdx(null);
      }
    };

    if (isTeacherMode && pauseToRepeat) {
      setRepeatCountdown(pauseDurationSec);
      return;
    }
    proceedToNext();
  };

  // Pause-to-repeat countdown timer in Teacher Mushaf
  useEffect(() => {
    if (
      !selectedSurah ||
      !isReciting ||
      !isTeacherMode ||
      repeatCountdown === null
    ) {
      return;
    }
    if (repeatCountdown <= 0) {
      setRepeatCountdown(null);
      if (activeRecitingVerseIdx === null) return;
      const shouldRepeatSame =
        repeatCount === 'loop' || currentRepeatNum < repeatCount;
      if (shouldRepeatSame) {
        setCurrentRepeatNum((r) => r + 1);
        playVerseAtIndex(
          selectedSurah,
          activeRecitingVerseIdx,
          activeTeacher.folder
        );
        return;
      }
      const safeEnd = Math.min(rangeEndIdx, selectedSurah.verses.length - 1);
      if (activeRecitingVerseIdx + 1 <= safeEnd) {
        setCurrentRepeatNum(1);
        playVerseAtIndex(
          selectedSurah,
          activeRecitingVerseIdx + 1,
          activeTeacher.folder
        );
        return;
      }
      stopRecitation();
      setCurrentRepeatNum(1);
      onNotify?.('بارك الله فيك! أتممت مقطع الحفظ المحدد');
      return;
    }

    const t = window.setTimeout(() => {
      setRepeatCountdown((c) => (c === null ? null : c - 1));
    }, 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    repeatCountdown,
    isReciting,
    isTeacherMode,
    selectedSurah,
    activeRecitingVerseIdx,
    currentRepeatNum,
    repeatCount,
    rangeEndIdx,
  ]);

  // Fallback reading-pace timer if external MP3 cannot stream
  useEffect(() => {
    if (
      !selectedSurah ||
      !isReciting ||
      !fallbackSyncMode ||
      activeRecitingVerseIdx === null ||
      repeatCountdown !== null
    ) {
      return;
    }
    const verse = selectedSurah.verses[activeRecitingVerseIdx];
    if (!verse) return;

    const wordCount = verse.text.split(/\s+/).length;
    const delayMs = Math.max(2400, Math.min(7200, wordCount * 520));

    const timer = window.setTimeout(() => {
      advanceAfterVerse();
    }, delayMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedSurah,
    isReciting,
    fallbackSyncMode,
    activeRecitingVerseIdx,
    repeatCountdown,
    isTeacherMode,
    pauseToRepeat,
    currentRepeatNum,
    repeatCount,
    rangeEndIdx,
  ]);

  // Simulated smart voice recitation progression (reveals words & highlights mistakes in red)
  useEffect(() => {
    if (!selectedSurah || !isTasmeeMode || !isListening) return;

    const timer = window.setInterval(() => {
      setTasmeeCursor((prev) => {
        const verse = selectedSurah.verses[prev.verseIdx];
        if (!verse) {
          setIsListening(false);
          return prev;
        }
        const words = verse.text.split(/\s+/).filter(Boolean);
        const key = `${verse.number}:${prev.wordIdx}`;

        if (
          words.length >= 4 &&
          prev.wordIdx === Math.floor(words.length / 2) &&
          prev.verseIdx % 2 === 0
        ) {
          setFlaggedWords((old) => (old.includes(key) ? old : [...old, key]));
        }

        if (prev.wordIdx + 1 < words.length) {
          return { verseIdx: prev.verseIdx, wordIdx: prev.wordIdx + 1 };
        }
        if (prev.verseIdx + 1 < selectedSurah.verses.length) {
          return { verseIdx: prev.verseIdx + 1, wordIdx: 0 };
        }

        setIsListening(false);
        onNotify?.(
          'أحسنت! اكتمل التسميع — راجع الكلمات الملوّنة بالأحمر إن وُجدت'
        );
        return { verseIdx: selectedSurah.verses.length, wordIdx: 0 };
      });
    }, 520);

    return () => window.clearInterval(timer);
  }, [selectedSurah, isTasmeeMode, isListening, onNotify]);

  const handleToggleSurahPlayback = () => {
    if (!selectedSurah) return;
    if (isReciting) {
      stopRecitation();
      return;
    }
    if (isTeacherMode) {
      setCurrentRepeatNum(1);
      setRepeatCountdown(null);
      const safeStart = Math.min(rangeStartIdx, selectedSurah.verses.length - 1);
      playVerseAtIndex(selectedSurah, safeStart, activeTeacher.folder);
      return;
    }
    const startIdx =
      activeRecitingVerseIdx !== null &&
      activeRecitingVerseIdx < selectedSurah.verses.length
        ? activeRecitingVerseIdx
        : 0;
    playVerseAtIndex(selectedSurah, startIdx);
  };

  const handleListenSingleVerse = (verseNumber: number) => {
    if (!selectedSurah) return;
    const idx = selectedSurah.verses.findIndex((v) => v.number === verseNumber);
    if (idx === -1) return;
    setCurrentRepeatNum(1);
    if (selectedMode === 'read') setReadSyncBarOpen(true);
    playVerseAtIndex(selectedSurah, idx);
    setSelectedVerseNumber(null);
  };

  const handleSwitchReciter = (nextId: string) => {
    setReciterId(nextId);
    const chosen = VERSE_RECITERS.find((r) => r.id === nextId);
    if (
      selectedSurah &&
      isReciting &&
      activeRecitingVerseIdx !== null &&
      chosen
    ) {
      playVerseAtIndex(selectedSurah, activeRecitingVerseIdx, chosen.folder);
    }
  };

  const resetTasmee = () => {
    setIsListening(false);
    setTasmeeCursor({ verseIdx: 0, wordIdx: 0 });
    setFlaggedWords([]);
  };

  const handleSelectMode = (mode: MushafMode) => {
    stopRecitation();
    setIsListening(false);
    setSelectedSurahId(null);
    setShowAllMutashabihat(false);
    setSelectedMode(mode);
  };

  const handleBackToModes = () => {
    stopRecitation();
    setIsListening(false);
    setSelectedSurahId(null);
    setShowAllMutashabihat(false);
    setSelectedMode(null);
  };

  const handleBackToSurahs = () => {
    stopRecitation();
    setIsListening(false);
    setActiveRecitingVerseIdx(null);
    setSelectedVerseNumber(null);
    setTafsirOpenVerse(null);
    setMutashabihatOpenVerse(null);
    setSelectedSurahId(null);
  };

  // ──────────────────────────────────────────────────────────────
  // STEP 1: Mode Selection Screen (Choose Mushaf Type FIRST)
  // ──────────────────────────────────────────────────────────────
  if (!selectedMode) {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#172621]">المصحف الشريف</h2>
          <p className="mt-0.5 text-xs text-[#566b63]">
            اختر وضع القراءة أو الحفظ المناسب لك أولاً ثم اختر السورة
          </p>
        </div>

        {/* Full 114-Surah Offline Mushaf (IndexedDB + Tafsir + Word Meanings + Asbab al-Nuzul) */}
        <button
          type="button"
          onClick={() => setOfflineModalOpen(true)}
          className="flex w-full items-center justify-between gap-3 rounded-3xl bg-gradient-to-bl from-[#0d4f3c] to-[#146c53] p-4 text-right text-white shadow-[0_10px_24px_-12px_rgba(13,79,60,0.45)] transition-transform active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e4c678]/20 text-[#f3dc9a] ring-1 ring-[#e4c678]/35">
              <WifiOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white">
                المصحف الكامل (114 سورة) بدون إنترنت
              </p>
              <p className="mt-0.5 text-[11px] text-white/80">
                التفسير الميسر · معاني الكلمات · أسباب النزول · بحث سريع وتخصيص الورد
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-xl bg-[#e4c678] px-2.5 py-1 text-[10.5px] font-bold text-[#0b382b] whitespace-nowrap">
            فتح
          </span>
        </button>

        <FullOfflineMushafModal
          open={offlineModalOpen}
          onClose={() => setOfflineModalOpen(false)}
          dailyWirdPages={dailyWirdPages}
          onChangeDailyWirdPages={(p) => onChangeDailyWirdPages?.(p)}
          onNotify={onNotify}
        />

        <div className="space-y-2.5">
          {MUSHAF_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => handleSelectMode(mode.id)}
              className="group flex w-full items-center gap-3.5 rounded-3xl bg-white p-4 text-right shadow-[0_6px_22px_-12px_rgba(13,79,60,0.14)] ring-1 ring-[#e6ede9] transition-all hover:bg-[#f8fbf9] active:scale-[0.99]"
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${mode.accentBg} ${mode.accentText}`}
              >
                <ModeIcon mode={mode.id} className="h-5.5 w-5.5" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-[#172621]">
                    {mode.title}
                  </span>
                  {mode.badgeText && (
                    <span className="rounded-lg bg-[#faf4e4] px-2 py-0.5 text-[10px] font-bold text-[#8c6a1c]">
                      {mode.badgeText}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-[#566b63]">
                  {mode.subtitle}
                </p>
              </div>

              <ChevronLeft
                className="h-4.5 w-4.5 shrink-0 text-[#8ea19a] transition-transform group-hover:-translate-x-0.5 group-hover:text-[#146c53]"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>

        {/* Saved Bookmarks Quick Summary */}
        {bookmarkedVerses.length > 0 && (
          <div className="rounded-2xl bg-[#faf4e4] px-4 py-3 text-xs text-[#7a5b16] ring-1 ring-[#e6d5a3]">
            <span className="font-bold">علاماتك المرجعية:</span>{' '}
            <span className="tabular-nums">
              لديك {bookmarkedVerses.length}{' '}
              {bookmarkedVerses.length === 1 ? 'آية محفوظة' : 'آيات محفوظة'}
            </span>
          </div>
        )}
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────
  // STEP 2: Surah List Screen (Tailored to Chosen Mode)
  // ──────────────────────────────────────────────────────────────
  if (!selectedSurah && activeModeMeta) {
    return (
      <div className="space-y-4">
        {/* Back to Modes + Selected Mode Header */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackToModes}
            className="flex min-h-[40px] items-center gap-1 rounded-xl bg-white px-3 text-xs font-semibold text-[#172621] shadow-sm hover:bg-[#eef4f1]"
          >
            <ChevronRight className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
            <span>الأوضاع</span>
          </button>

          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${activeModeMeta.accentBg} ${activeModeMeta.accentText}`}
          >
            <ModeIcon mode={activeModeMeta.id} className="h-3.5 w-3.5" />
            <span>{activeModeMeta.title}</span>
          </span>
        </div>

        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e6ede9]">
          <h2 className="text-base font-bold text-[#172621]">
            اختر السورة للبدء
          </h2>
          <p className="mt-0.5 text-xs text-[#566b63]">
            {activeModeMeta.subtitle}
          </p>

          {isMutashabihatMode && (
            <button
              type="button"
              onClick={() => setShowAllMutashabihat((v) => !v)}
              className={`mt-3 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
                showAllMutashabihat
                  ? 'bg-[#146c53] text-white'
                  : 'bg-[#fdeceb] text-[#b42318] hover:bg-[#fbdad8]'
              }`}
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {showAllMutashabihat
                  ? 'العودة إلى قائمة السور'
                  : 'استعراض دليل متشابهات القرآن كاملاً'}
              </span>
            </button>
          )}
        </div>

        {isMutashabihatMode && showAllMutashabihat ? (
          <MutashabihatView />
        ) : (
          <div className="overflow-hidden rounded-3xl bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]">
            <ul className="divide-y divide-[#eef3f0]">
              {surahs.map((surah) => {
                const bookmarked = bookmarkedSurahIds.includes(surah.id);
                const hasVerseMark = bookmarkedVerses.some((k) =>
                  k.startsWith(`${surah.id}:`)
                );
                const mutCount = surah.verses.reduce(
                  (sum, v) =>
                    sum + findMutashabihatForVerse(surah.id, v.number).length,
                  0
                );

                return (
                  <li key={surah.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedSurahId(surah.id)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-4 text-right transition-colors hover:bg-[#f6faf8] active:bg-[#edf5f1]"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e9f3ef] text-sm font-bold text-[#0d4f3c] tabular-nums">
                          {surah.number}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-uthmani text-lg font-bold text-[#172621]">
                              {surah.name}
                            </span>
                            {(bookmarked || hasVerseMark) && (
                              <Bookmark
                                className="h-3.5 w-3.5 shrink-0 text-[#c49a3a]"
                                fill="currentColor"
                                aria-label="علامة مرجعية"
                              />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#566b63]">
                            {surah.revelationType} · {surah.versesCountLabel}
                            {isMutashabihatMode && mutCount > 0
                              ? ` · ${mutCount} ${mutCount === 1 ? 'موضع متشابه' : 'مواضع متشابهة'}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${activeModeMeta.accentBg} ${activeModeMeta.accentText}`}
                      >
                        <ModeIcon
                          mode={activeModeMeta.id}
                          className="h-3.5 w-3.5"
                        />
                        <span>
                          {isTeacherMode
                            ? 'تحفيظ'
                            : isTasmeeMode
                              ? 'تسميع'
                              : isTajweedMode
                                ? 'تجويد'
                                : isMutashabihatMode
                                  ? 'مقارنة'
                                  : 'قراءة'}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────
  // STEP 3: Focused Surah Reader (Tailored Strictly to Chosen Mode)
  // ──────────────────────────────────────────────────────────────
  if (!selectedSurah || !activeModeMeta) return null;

  const isSurahBookmarked = bookmarkedSurahIds.includes(selectedSurah.id);
  const activeVerseObj =
    activeRecitingVerseIdx !== null
      ? selectedSurah.verses[activeRecitingVerseIdx]
      : null;

  const totalTasmeeWords = selectedSurah.verses.reduce(
    (sum, v) => sum + v.text.split(/\s+/).filter(Boolean).length,
    0
  );
  const revealedTasmeeWords = selectedSurah.verses.reduce((sum, v, vIdx) => {
    const len = v.text.split(/\s+/).filter(Boolean).length;
    if (vIdx < tasmeeCursor.verseIdx) return sum + len;
    if (vIdx === tasmeeCursor.verseIdx)
      return sum + Math.min(tasmeeCursor.wordIdx, len);
    return sum;
  }, 0);
  const tasmeeDone =
    tasmeeCursor.verseIdx >= selectedSurah.verses.length &&
    totalTasmeeWords > 0;

  const surahMutashabihatVerses = selectedSurah.verses.filter(
    (v) => findMutashabihatForVerse(selectedSurah.id, v.number).length > 0
  );
  const displayedVerses =
    isMutashabihatMode && mutashabihatOnlyDiffVerses
      ? surahMutashabihatVerses
      : selectedSurah.verses;

  const applyTajweed = isTajweedMode && tajweedActive;

  return (
    <div className="relative space-y-3.5">
      {/* Hidden audio element for real per-verse recitation */}
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => {
          if (!selectedSurah || activeRecitingVerseIdx === null) return;
          advanceAfterVerse();
        }}
        onError={() => {
          if (isReciting) {
            setFallbackSyncMode(true);
          }
        }}
      />

      {/* Minimal Mode-Focused Top Toolbar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={handleBackToSurahs}
            className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 text-xs font-semibold text-[#172621] shadow-sm hover:bg-[#eef4f1]"
          >
            <ChevronRight className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
            <span>السور</span>
          </button>

          <button
            type="button"
            onClick={handleBackToModes}
            title="تغيير وضع المصحف"
            className={`flex min-h-[40px] min-w-0 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-bold shadow-sm transition-colors ${activeModeMeta.accentBg} ${activeModeMeta.accentText}`}
          >
            <ModeIcon
              mode={activeModeMeta.id}
              className="h-3.5 w-3.5 shrink-0"
            />
            <span className="truncate">
              {activeModeMeta.id === 'read'
                ? 'المقروء'
                : activeModeMeta.id === 'tajweed'
                  ? 'التجويد الملون'
                  : activeModeMeta.id === 'teacher'
                    ? 'المعلم'
                    : activeModeMeta.id === 'tasmee'
                      ? 'التسميع الذكي'
                      : 'المتشابهات'}
            </span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="flex items-center rounded-xl bg-white p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(19, s - 2))}
              aria-label="تصغير الخط"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#415950] hover:bg-[#f1f6f3]"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(32, s + 2))}
              aria-label="تكبير الخط"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#415950] hover:bg-[#f1f6f3]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(selectedSurah.id)}
            aria-label={
              isSurahBookmarked ? 'إزالة العلامة المرجعية' : 'حفظ السورة'
            }
            className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm transition-colors ${
              isSurahBookmarked
                ? 'bg-[#faf4e4] text-[#b08624]'
                : 'bg-white text-[#566b63] hover:bg-[#eef4f1]'
            }`}
          >
            <Bookmark
              className="h-4.5 w-4.5"
              fill={isSurahBookmarked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* ─── DEDICATED MODE TOOLBARS (ONLY FOR THE CHOSEN MODE) ─── */}

      {/* Mode 1: المصحف المقروء — instant Tafsir hint, font selector & optional audio */}
      {selectedMode === 'read' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2.5 shadow-sm ring-1 ring-[#e6ede9]">
            <p className="min-w-0 truncate text-[11px] font-medium text-[#566b63]">
              اضغط على أي آية للتفسير الفوري
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              {onChangeArabicFont && (
                <button
                  type="button"
                  onClick={() => setFontPickerOpen((v) => !v)}
                  className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    fontPickerOpen
                      ? 'bg-[#c49a3a] text-white'
                      : 'bg-[#faf4e4] text-[#8c6a1c] hover:bg-[#f2e5bf]'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>الخط</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setReadSyncBarOpen((v) => !v)}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  readSyncBarOpen || isReciting
                    ? 'bg-[#146c53] text-white'
                    : 'bg-[#e9f3ef] text-[#0d4f3c] hover:bg-[#dcebe4]'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>استماع</span>
              </button>
            </div>
          </div>

          {fontPickerOpen && onChangeArabicFont && (
            <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#e6ede9]">
              <p className="mb-2 text-[11px] font-bold text-[#0d4f3c]">
                اختر نوع الخط العربي:
              </p>
              <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
                {ARABIC_FONT_OPTIONS.map((font) => {
                  const active = arabicFontId === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onChangeArabicFont(font.id)}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#146c53] text-white'
                          : 'bg-[#f3f8f6] text-[#415950] hover:bg-[#e5f0ec]'
                      }`}
                      style={{ fontFamily: font.fontFamily }}
                    >
                      {font.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(readSyncBarOpen || isReciting) && (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-bl from-[#0d4f3c] to-[#166e55] p-3 text-white shadow-[0_8px_22px_-10px_rgba(13,79,60,0.34)]">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleSurahPlayback}
                  aria-label={
                    isReciting ? 'إيقاف التلاوة' : 'تشغيل التلاوة مع تظليل الآيات'
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e4c678] text-[#0d4f3c] shadow-sm transition-transform active:scale-95"
                >
                  {isReciting ? (
                    <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                  ) : (
                    <Play
                      className="h-4 w-4 fill-current translate-x-[-1px]"
                      aria-hidden="true"
                    />
                  )}
                </button>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    {isReciting && activeVerseObj
                      ? `الآية ${activeVerseObj.number} · جاري التلاوة`
                      : 'تلاوة متزامنة مع التظليل'}
                  </p>
                  <p className="mt-0.5 truncate text-[10.5px] text-white/75">
                    {fallbackSyncMode && isReciting
                      ? 'تظليل تلقائي للمعاينة'
                      : `بصوت ${activeReciter.label}`}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1 rounded-xl bg-white/12 p-1">
                {VERSE_RECITERS.map((rec) => {
                  const active = rec.id === reciterId;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => handleSwitchReciter(rec.id)}
                      className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#0d4f3c]'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {rec.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode 3: مصحف التجويد الملون — inline rule labels above words */}
      {isTajweedMode && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-sm ring-1 ring-[#dce6e1]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0d4f3c]">
              <Palette className="h-4 w-4 shrink-0 text-[#146c53]" aria-hidden="true" />
              <span>أحكام التجويد فوق الكلمات مباشرة</span>
            </div>
            <p className="mt-0.5 text-[10.5px] text-[#566b63]">
              يظهر اسم الحكم بلونه المميز فوق كل كلمة مع تلوين الحرف
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={tajweedActive}
            onClick={() => setTajweedActive((v) => !v)}
            className={`min-h-[32px] shrink-0 rounded-xl px-3 text-[11px] font-bold transition-colors whitespace-nowrap ${
              tajweedActive
                ? 'bg-[#146c53] text-white'
                : 'bg-[#eef4f1] text-[#566b63]'
            }`}
          >
            {tajweedActive ? 'مفعّل' : 'إظهار'}
          </button>
        </div>
      )}

      {/* Mode 4: المصحف المعلم (للتحفيظ والترديد) */}
      {isTeacherMode && (
        <section className="space-y-3 rounded-3xl bg-white p-3.5 shadow-[0_8px_24px_-12px_rgba(13,79,60,0.2)] ring-1 ring-[#c9e1d6]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e9f3ef] text-[#0d4f3c]">
                <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-[#0d4f3c]">
                  المصحف المعلم (للتحفيظ والترديد)
                </h3>
                <p className="text-[10.5px] text-[#566b63] tabular-nums">
                  {isReciting && repeatCountdown !== null
                    ? `ردّد الآية الآن... ${repeatCountdown} ث`
                    : isReciting && activeVerseObj
                      ? `الآية ${activeVerseObj.number} · التكرار ${
                          repeatCount === 'loop'
                            ? `${currentRepeatNum} (مستمر)`
                            : `${currentRepeatNum} من ${repeatCount}`
                        }`
                      : 'اضبط النطاق والتكرار وابدأ الترديد خلف الشيخ'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleSurahPlayback}
              aria-label={
                isReciting ? 'إيقاف المصحف المعلم' : 'تشغيل المصحف المعلم'
              }
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm transition-transform active:scale-95 ${
                isReciting
                  ? 'bg-[#c49a3a] text-white'
                  : 'bg-[#146c53] text-white hover:bg-[#0f5a44]'
              }`}
            >
              {isReciting ? (
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Play
                  className="h-4 w-4 fill-current translate-x-[-1px]"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          {isReciting && repeatCountdown !== null && (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#faf4e4] px-3 py-2 text-xs font-bold text-[#7d5d14] ring-1 ring-[#e6d5a3] tabular-nums">
              <Timer
                className="h-4 w-4 animate-pulse text-[#b08624]"
                aria-hidden="true"
              />
              <span>
                فترة صمت للترديد — ردّد الآية الآن ({repeatCountdown} ث)
              </span>
            </div>
          )}

          {/* Teacher Reciter Selection */}
          <div className="grid grid-cols-2 gap-1.5">
            {TEACHER_RECITERS.map((rec) => {
              const active = rec.id === teacherReciterId;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    setTeacherReciterId(rec.id);
                    if (isReciting && activeRecitingVerseIdx !== null) {
                      playVerseAtIndex(
                        selectedSurah,
                        activeRecitingVerseIdx,
                        rec.folder
                      );
                    }
                  }}
                  className={`min-h-[36px] rounded-xl px-2 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#146c53] text-white shadow-sm'
                      : 'bg-[#f3f8f6] text-[#415950] hover:bg-[#e5f0ec]'
                  }`}
                >
                  {rec.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Verse Range */}
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between gap-2 rounded-xl bg-[#f7faf8] px-2.5 py-1.5 text-[11px] font-semibold text-[#415950] ring-1 ring-[#e2ebe7]">
              <span>من آية</span>
              <select
                value={rangeStartIdx}
                onChange={(e) => {
                  const nextStart = Number(e.target.value);
                  setRangeStartIdx(nextStart);
                  if (nextStart > rangeEndIdx) setRangeEndIdx(nextStart);
                }}
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-[#0d4f3c] focus:outline-none tabular-nums"
              >
                {selectedSurah.verses.map((v, i) => (
                  <option key={v.number} value={i}>
                    {v.number}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-2 rounded-xl bg-[#f7faf8] px-2.5 py-1.5 text-[11px] font-semibold text-[#415950] ring-1 ring-[#e2ebe7]">
              <span>إلى آية</span>
              <select
                value={rangeEndIdx}
                onChange={(e) => {
                  const nextEnd = Number(e.target.value);
                  setRangeEndIdx(nextEnd);
                  if (nextEnd < rangeStartIdx) setRangeStartIdx(nextEnd);
                }}
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-[#0d4f3c] focus:outline-none tabular-nums"
              >
                {selectedSurah.verses.map((v, i) => (
                  <option key={v.number} value={i}>
                    {v.number}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Repeat Count & Pause Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef3f0] pt-2.5">
            <div className="flex items-center gap-1.5">
              <span className="flex items-center gap-1 text-[11px] font-semibold text-[#566b63]">
                <Repeat
                  className="h-3.5 w-3.5 text-[#146c53]"
                  aria-hidden="true"
                />
                <span>التكرار:</span>
              </span>
              <div className="flex items-center gap-1 rounded-xl bg-[#eef4f1] p-0.5">
                {REPEAT_OPTIONS.map((opt) => {
                  const active = repeatCount === opt.value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => {
                        setRepeatCount(opt.value);
                        setCurrentRepeatNum(1);
                      }}
                      className={`min-h-[28px] rounded-lg px-2 text-[10.5px] font-bold transition-colors whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-white text-[#0d4f3c] shadow-sm'
                          : 'text-[#566b63] hover:text-[#172621]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={pauseToRepeat}
              onClick={() => setPauseToRepeat((p) => !p)}
              className={`flex min-h-[32px] items-center gap-1.5 rounded-xl px-2.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                pauseToRepeat
                  ? 'bg-[#faf4e4] text-[#7d5d14] ring-1 ring-[#e6d5a3]'
                  : 'bg-[#f3f7f5] text-[#566b63]'
              }`}
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>فترة صمت للترديد ({pauseDurationSec}ث)</span>
            </button>
          </div>

          {pauseToRepeat && (
            <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#566b63]">
              <span>مدة الانتظار بعد كل آية للترديد:</span>
              <div className="flex items-center gap-1">
                {[3, 4, 5, 6].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setPauseDurationSec(sec)}
                    className={`h-7 w-7 rounded-lg text-[10.5px] font-bold tabular-nums transition-colors ${
                      pauseDurationSec === sec
                        ? 'bg-[#c49a3a] text-white'
                        : 'bg-[#f3f7f5] text-[#566b63] hover:bg-[#e5eeea]'
                    }`}
                  >
                    {sec}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Mode 5: مصحف التسميع الذكي (اختبر حفظك) */}
      {isTasmeeMode && (
        <div className="rounded-3xl bg-gradient-to-bl from-[#0d4f3c] to-[#165e49] p-4 text-center text-white shadow-[0_10px_26px_-10px_rgba(13,79,60,0.4)]">
          <p className="text-xs font-bold text-[#f3dc9a]">
            اختبر حفظك · {selectedSurah.name}
          </p>
          <p className="mt-0.5 text-[11px] text-white/80 tabular-nums">
            {tasmeeDone
              ? `اكتمل التسميع · كلمات تحتاج تصحيح: ${flaggedWords.length}`
              : `تم الكشف عن ${revealedTasmeeWords} من ${totalTasmeeWords} كلمة · ملاحظات: ${flaggedWords.length}`}
          </p>

          <div className="mt-4 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={resetTasmee}
              aria-label="إعادة التسميع"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <RotateCcw className="h-4.5 w-4.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (tasmeeDone) {
                  resetTasmee();
                  setIsListening(true);
                } else {
                  setIsListening((l) => !l);
                }
              }}
              aria-label={
                isListening ? 'إيقاف الميكروفون' : 'بدء الاستماع للتسميع'
              }
              className={`relative flex h-20 w-20 items-center justify-center rounded-full transition-transform active:scale-95 ${
                isListening
                  ? 'bg-[#e14f5b] text-white shadow-[0_0_0_10px_rgba(225,79,91,0.22)]'
                  : 'bg-[#e4c678] text-[#093226] shadow-[0_10px_24px_-8px_rgba(228,198,120,0.6)]'
              }`}
            >
              {isListening && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border-2 border-[#f8a5ad] animate-ping"
                />
              )}
              {isListening ? (
                <MicOff className="relative h-8 w-8" aria-hidden="true" />
              ) : (
                <Mic className="relative h-8 w-8" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsListening(false);
                setTasmeeCursor({
                  verseIdx: selectedSurah.verses.length,
                  wordIdx: 0,
                });
              }}
              aria-label="إظهار كل الآيات"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <Eye className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-3 text-[11px] font-medium text-[#d8ece4]">
            {isListening
              ? 'جاري الاستماع لصوتك وإظهار الآيات تدريجياً...'
              : 'اضغط على زر الميكروفون الكبير لبدء محاكاة التسميع الذكي'}
          </p>
        </div>
      )}

      {/* Mode 6: متشابهات القرآن — simple filter bar */}
      {isMutashabihatMode && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-sm ring-1 ring-[#f2c1bc]">
          <p className="text-[11px] font-bold text-[#b42318] tabular-nums">
            {surahMutashabihatVerses.length}{' '}
            {surahMutashabihatVerses.length === 1
              ? 'آية لها متشابهات في هذه السورة'
              : 'آيات لها متشابهات في هذه السورة'}
          </p>
          {surahMutashabihatVerses.length > 0 && (
            <button
              type="button"
              onClick={() => setMutashabihatOnlyDiffVerses((v) => !v)}
              className={`min-h-[32px] shrink-0 rounded-xl px-2.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                mutashabihatOnlyDiffVerses
                  ? 'bg-[#b42318] text-white'
                  : 'bg-[#fdeceb] text-[#b42318] hover:bg-[#fbdad8]'
              }`}
            >
              {mutashabihatOnlyDiffVerses
                ? 'عرض كل الآيات'
                : 'المتشابهات فقط'}
            </button>
          )}
        </div>
      )}

      {/* ─── MUSHAF PAGE CARD ─── */}
      <article className="rounded-3xl bg-[#fffdf7] px-4 py-5 shadow-[0_8px_28px_-12px_rgba(13,79,60,0.16)] ring-1 ring-[#e8dfca]">
        {/* Decorative Surah Header */}
        <header className="rounded-2xl border border-[#e7dac0] bg-[#faf4e4]/70 px-4 py-3 text-center">
          <h2 className="font-uthmani text-2xl font-bold text-[#0d4f3c]">
            {selectedSurah.name}
          </h2>
          <p className="mt-0.5 text-[11px] text-[#6a7972]">
            {selectedSurah.revelationType} · {selectedSurah.versesCountLabel}
          </p>
        </header>

        {selectedSurah.id !== 'fatihah' && (
          <p className="mt-4 text-center font-uthmani text-xl text-[#8c6a1c]">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
        )}

        {/* Verses List (tailored to Read / Tajweed / Teacher / Tasmee / Mutashabihat) */}
        <div className="mt-4 space-y-2.5">
            {displayedVerses.map((verse) => {
              const originalIdx = selectedSurah.verses.findIndex(
                (v) => v.number === verse.number
              );
              const verseKey = `${selectedSurah.id}:${verse.number}`;
              const isHighlighted =
                !isTasmeeMode && activeRecitingVerseIdx === originalIdx;
              const isMenuOpen =
                !isTasmeeMode &&
                !isMutashabihatMode &&
                selectedVerseNumber === verse.number;
              const isTafsirOpen =
                !isTasmeeMode && tafsirOpenVerse === verse.number;
              const verseMutashabihat = findMutashabihatForVerse(
                selectedSurah.id,
                verse.number
              );
              const isMutashabihatExpanded =
                (isMutashabihatMode && verseMutashabihat.length > 0) ||
                mutashabihatOpenVerse === verse.number;
              const isBookmarked = bookmarkedVerses.includes(verseKey);
              const verseTrans = VERSE_TRANSLATIONS[verseKey];
              const isTransVisible =
                !isTasmeeMode &&
                !isMutashabihatMode &&
                !!verseTrans &&
                (showTranslationsByDefault ||
                  translatedVerses.includes(verseKey));
              const verseWords = verse.text.split(/\s+/).filter(Boolean);

              return (
                <div
                  key={verse.number}
                  ref={(el) => {
                    verseRefs.current[verse.number] = el;
                  }}
                  className={`rounded-2xl px-3 py-3 transition-all duration-200 ${
                    isHighlighted
                      ? 'bg-[#e7f4ee] ring-1 ring-[#1b7a60]/35 shadow-sm'
                      : isMutashabihatMode && verseMutashabihat.length > 0
                        ? 'bg-[#fff9f8] ring-1 ring-[#f2c1bc]'
                        : isMenuOpen
                          ? 'bg-[#f8f2e2] ring-1 ring-[#c49a3a]/35'
                          : 'hover:bg-[#faf6eb]'
                  }`}
                >
                  <button
                    type="button"
                    disabled={isTasmeeMode || isMutashabihatMode}
                    onClick={() => {
                      const opening = !isMenuOpen;
                      setSelectedVerseNumber(opening ? verse.number : null);
                      if (selectedMode === 'read') {
                        setTafsirOpenVerse(opening ? verse.number : null);
                      }
                    }}
                    className="block w-full text-right disabled:cursor-default"
                  >
                    <p
                      dir="rtl"
                      className={`font-uthmani ${
                        applyTajweed ? 'leading-[2.1]' : 'leading-[2.2]'
                      } ${isHighlighted ? 'text-[#0a4132]' : 'text-[#172621]'}`}
                      style={{ fontSize: `${fontSize}px` }}
                    >
                      {isTasmeeMode ? (
                        verseWords.map((word, wIdx) => {
                          const wordRevealed =
                            originalIdx < tasmeeCursor.verseIdx ||
                            (originalIdx === tasmeeCursor.verseIdx &&
                              wIdx < tasmeeCursor.wordIdx);
                          const wordKey = `${verse.number}:${wIdx}`;
                          const isError = flaggedWords.includes(wordKey);

                          if (!wordRevealed) {
                            return (
                              <span
                                key={wordKey}
                                className="mx-1 inline-block tracking-widest text-[#b9c6c0]"
                                aria-label="كلمة مخفية"
                              >
                                •••
                              </span>
                            );
                          }

                          return (
                            <span
                              key={wordKey}
                              className={
                                isError
                                  ? 'mx-0.5 rounded-md bg-[#fdeceb] px-1 text-[#c92a2a] underline decoration-[#c92a2a] decoration-2 underline-offset-4'
                                  : 'mx-0.5 text-[#0d4f3c]'
                              }
                            >
                              {word}{' '}
                            </span>
                          );
                        })
                      ) : applyTajweed ? (
                        renderTajweedText(verse.text)
                      ) : (
                        verse.text
                      )}{' '}
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full align-middle font-sans text-[11px] font-bold tabular-nums ${
                          isHighlighted
                            ? 'bg-[#146c53] text-white'
                            : 'bg-[#f6ebd0] text-[#8c6a1c]'
                        }`}
                      >
                        {verse.number}
                      </span>
                      {isBookmarked && !isTasmeeMode && (
                        <Bookmark
                          className="mr-1.5 inline-block h-4 w-4 align-middle text-[#c49a3a]"
                          fill="currentColor"
                          aria-label="علامة مرجعية"
                        />
                      )}
                    </p>
                  </button>

                  {/* Translation & Transliteration Panel */}
                  {isTransVisible && (
                    <div
                      dir="ltr"
                      className="mt-2.5 space-y-1 rounded-xl bg-white/90 px-3 py-2 text-left ring-1 ring-[#e6ede9]"
                    >
                      <p className="text-[11px] font-medium italic text-[#146c53]">
                        {verseTrans.transliteration}
                      </p>
                      <p className="text-xs leading-relaxed text-[#394f47]">
                        {verseTrans.translation}
                      </p>
                    </div>
                  )}

                  {/* Quick-Action Menu on Verse Tap */}
                  {isMenuOpen && (
                    <div className="animate-sheet-up mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#e8dec3] pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setTafsirOpenVerse(
                            isTafsirOpen ? null : verse.number
                          );
                          setSelectedVerseNumber(null);
                        }}
                        className="flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-2.5 text-xs font-semibold text-[#0d4f3c] shadow-sm ring-1 ring-[#dfebe5] hover:bg-[#eef6f2] whitespace-nowrap"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>تفسير</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleListenSingleVerse(verse.number)}
                        className="flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#146c53] px-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0f5a44] whitespace-nowrap"
                      >
                        <Headphones
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>استماع</span>
                      </button>

                      {verseMutashabihat.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMutashabihatOpenVerse(
                              mutashabihatOpenVerse === verse.number
                                ? null
                                : verse.number
                            );
                            setTafsirOpenVerse(null);
                            setSelectedVerseNumber(null);
                          }}
                          className="flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#fdeceb] px-2.5 text-xs font-semibold text-[#b42318] shadow-sm hover:bg-[#fbdad8] whitespace-nowrap"
                        >
                          <GitCompareArrows
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>المتشابهات</span>
                        </button>
                      )}

                      {verseTrans && !showTranslationsByDefault && (
                        <button
                          type="button"
                          onClick={() => {
                            setTranslatedVerses((prev) =>
                              prev.includes(verseKey)
                                ? prev.filter((k) => k !== verseKey)
                                : [...prev, verseKey]
                            );
                            setSelectedVerseNumber(null);
                          }}
                          className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#eef6f2] px-2.5 text-xs font-semibold text-[#0d4f3c] hover:bg-[#dcebe4] whitespace-nowrap"
                        >
                          <Languages
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>
                            {translatedVerses.includes(verseKey) ? 'إخفاء' : 'EN'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onToggleVerseBookmark(selectedSurah.id, verse.number);
                          onNotify?.(
                            isBookmarked
                              ? `تمت إزالة العلامة عن الآية ${verse.number}`
                              : `وُضعت علامة مرجعية عند الآية ${verse.number}`
                          );
                          setSelectedVerseNumber(null);
                        }}
                        className={`flex min-h-[36px] items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-semibold shadow-sm whitespace-nowrap ${
                          isBookmarked
                            ? 'bg-[#c49a3a] text-white'
                            : 'bg-[#faf4e4] text-[#8c6a1c] ring-1 ring-[#e6d6aa] hover:bg-[#f2e6c6]'
                        }`}
                      >
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={isBookmarked ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                        <span>{isBookmarked ? 'محفوظة' : 'علامة'}</span>
                      </button>
                    </div>
                  )}

                  {/* Tafsir Panel */}
                  {isTafsirOpen && (
                    <div className="mt-3 rounded-xl bg-white p-3.5 text-right ring-1 ring-[#dbe7e1]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#146c53]">
                          التفسير الميسّر · الآية {verse.number}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTafsirOpenVerse(null)}
                          aria-label="إغلاق التفسير"
                          className="rounded-lg p-1 text-[#788c84] hover:bg-[#f2f6f4]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#394f47]">
                        {verse.tafsir}
                      </p>
                    </div>
                  )}

                  {/* Mutashabihat Comparison Card (Auto-shown in Mutashabihat mode, or popup in other modes) */}
                  {isMutashabihatExpanded && verseMutashabihat.length > 0 && (
                    <div className="mt-3 space-y-2.5 rounded-2xl bg-white p-3.5 text-right ring-1 ring-[#f2c1bc]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#b42318]">
                          <GitCompareArrows
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>متشابهات الآية {verse.number}</span>
                        </span>
                        {!isMutashabihatMode && (
                          <button
                            type="button"
                            onClick={() => setMutashabihatOpenVerse(null)}
                            aria-label="إغلاق المتشابهات"
                            className="rounded-lg p-1 text-[#788c84] hover:bg-[#f2f6f4]"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      {verseMutashabihat.map((group) => (
                        <MutashabihatComparisonCard
                          key={group.id}
                          group={group}
                          compact
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
      </article>
    </div>
  );
}
