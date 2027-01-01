import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  CloudDownload,
  Loader2,
  Minus,
  Plus,
  Search,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { ALL_114_SURAHS } from '../data/extraData';
import {
  downloadEntireQuranOffline,
  fetchAndCacheSingleSurah,
  getCachedSurahCount,
  OfflineSurahRecord,
  OfflineVerseRecord,
  QuranSearchHit,
  searchOfflineQuran,
} from '../utils/quranIndexedDb';
import {
  findAsbabAlNuzul,
  findWordMeaningsInAyah,
} from '../data/quranOfflineExtras';

interface FullOfflineMushafModalProps {
  open: boolean;
  onClose: () => void;
  dailyWirdPages: number;
  onChangeDailyWirdPages: (nextPages: number) => void;
  onNotify?: (msg: string) => void;
}

export function FullOfflineMushafModal({
  open,
  onClose,
  dailyWirdPages,
  onChangeDailyWirdPages,
  onNotify,
}: FullOfflineMushafModalProps) {
  const [cachedCount, setCachedCount] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');

  const [surahQuery, setSurahQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'surahs' | 'verses'>('surahs');
  const [verseQuery, setVerseQuery] = useState('');
  const [searchHits, setSearchHits] = useState<QuranSearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  const [activeSurah, setActiveSurah] = useState<OfflineSurahRecord | null>(
    null
  );
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [selectedVerse, setSelectedVerse] = useState<{
    surahNumber: number;
    surahName: string;
    verse: OfflineVerseRecord;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    void getCachedSurahCount().then(setCachedCount);
  }, [open]);

  useEffect(() => {
    if (!open || searchMode !== 'verses') return;
    const timer = window.setTimeout(() => {
      if (verseQuery.trim().length < 2) {
        setSearchHits([]);
        return;
      }
      setSearching(true);
      void searchOfflineQuran(verseQuery).then((hits) => {
        setSearchHits(hits);
        setSearching(false);
      });
    }, 220);
    return () => window.clearTimeout(timer);
  }, [open, searchMode, verseQuery]);

  if (!open) return null;

  const handleDownloadAll = async () => {
    if (downloading) return;
    setDownloading(true);
    setProgressPct(5);
    setProgressLabel('جارٍ التحضير لتحميل المصحف كاملاً...');
    try {
      const count = await downloadEntireQuranOffline((pct, label) => {
        setProgressPct(pct);
        setProgressLabel(label);
      });
      setCachedCount(count);
      onNotify?.('تم تحميل المصحف كاملاً (114 سورة) والتفسير للعمل بدون إنترنت');
    } catch {
      setProgressLabel('تعذّر التحميل حالياً — تأكد من الاتصال بالإنترنت وحاول مرة أخرى.');
      onNotify?.('تعذّر إكمال التحميل حالياً، يمكنك فتح السور الفردية عند توفر الإنترنت.');
    } finally {
      setDownloading(false);
    }
  };

  const handleOpenSurah = async (surahNumber: number) => {
    setLoadingSurah(true);
    try {
      const record = await fetchAndCacheSingleSurah(surahNumber);
      setActiveSurah(record);
      const count = await getCachedSurahCount();
      setCachedCount(count);
    } catch {
      onNotify?.('هذه السورة غير محفوظة محلياً بعد — اتصل بالإنترنت لتحميلها أولاً.');
    } finally {
      setLoadingSurah(false);
    }
  };

  const filteredSurahs = ALL_114_SURAHS.filter((s) => {
    const q = surahQuery.trim();
    if (!q) return true;
    return s.name.includes(q) || String(s.number) === q;
  });

  const asbabText = selectedVerse
    ? findAsbabAlNuzul(
        selectedVerse.surahNumber,
        selectedVerse.verse.numberInSurah
      )
    : null;
  const wordMeanings = selectedVerse
    ? findWordMeaningsInAyah(selectedVerse.verse.text)
    : [];

  return (
    <div
      className="safe-area-overlay absolute inset-0 z-50 flex flex-col bg-[#f5f8f6]"
      role="dialog"
      aria-modal="true"
      aria-label="المصحف الكامل 114 سورة بدون إنترنت"
    >
      {/* Top Bar */}
      <div className="safe-area-top flex shrink-0 items-center justify-between gap-2 border-b border-[#e0eae5] bg-white px-4 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          {activeSurah ? (
            <button
              type="button"
              onClick={() => setActiveSurah(null)}
              aria-label="العودة لقائمة السور"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef5f2] text-[#0d4f3c]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0d4f3c] text-[#f3dc9a]">
              <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[#0d4f3c]">
              {activeSurah ? activeSurah.name : 'المصحف الكامل (114 سورة)'}
            </h2>
            <p className="flex items-center gap-1 text-[10.5px] text-[#5c736b]">
              <WifiOff className="h-3 w-3 shrink-0 text-[#c49a3a]" aria-hidden="true" />
              <span>محفوظ محلياً في IndexedDB: {cachedCount} / 114 سورة</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق المصحف الكامل"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f1f6f4] text-[#455c54]"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="mobile-scroll flex-1 overflow-y-auto px-4 pb-8 pt-3">
        {!activeSurah ? (
          <div className="space-y-3">
            {/* Offline Bulk Download Card */}
            <div className="rounded-3xl bg-gradient-to-bl from-[#0d4f3c] to-[#146c53] p-4 text-white shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold">
                    {cachedCount >= 114
                      ? 'المصحف كاملاً جاهز للعمل بدون إنترنت'
                      : 'تحميل المصحف الكامل والتفسير الميسر'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/80">
                    {cachedCount >= 114
                      ? 'تصفّح الـ 114 سورة وابحث في جميع الآيات بدون أي اتصال.'
                      : 'تحميل لمرة واحدة فقط من api.alquran.cloud وحفظه في IndexedDB.'}
                  </p>
                </div>
                {cachedCount < 114 && (
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => void handleDownloadAll()}
                    className="flex shrink-0 items-center gap-1 rounded-xl bg-[#e4c678] px-3 py-2 text-[11px] font-bold text-[#0b382b] disabled:opacity-70"
                  >
                    {downloading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudDownload className="h-3.5 w-3.5" />
                    )}
                    <span>{downloading ? 'جارٍ...' : 'تحميل'}</span>
                  </button>
                )}
              </div>

              {(downloading || progressLabel) && (
                <div className="mt-3 space-y-1.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-[#e4c678] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="text-[10.5px] text-white/90">{progressLabel}</p>
                </div>
              )}
            </div>

            {/* Daily Wird Page Goal Quick Adjuster (+ / -) */}
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3.5 py-2.5 shadow-sm ring-1 ring-[#e2ebe7]">
              <div>
                <p className="text-xs font-bold text-[#0d4f3c]">
                  ورد القراءة اليومي (بالصفحات)
                </p>
                <p className="text-[10.5px] text-[#60766e]">
                  يُحدّث هدف الختمة في الصفحة الرئيسية مباشرة
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeDailyWirdPages(Math.max(1, dailyWirdPages - 1))
                  }
                  aria-label="إنقاص عدد صفحات الورد"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef4f1] text-[#0d4f3c]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[44px] text-center text-xs font-bold tabular-nums text-[#0d4f3c]">
                  {dailyWirdPages} ص
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeDailyWirdPages(Math.min(40, dailyWirdPages + 1))
                  }
                  aria-label="زيادة عدد صفحات الورد"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d4f3c] text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Search Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#e7efeb] p-1">
              <button
                type="button"
                onClick={() => setSearchMode('surahs')}
                className={`min-h-[38px] rounded-xl text-xs font-bold transition-colors ${
                  searchMode === 'surahs'
                    ? 'bg-white text-[#0d4f3c] shadow-sm'
                    : 'text-[#556b63]'
                }`}
              >
                فهرس السور (114)
              </button>
              <button
                type="button"
                onClick={() => setSearchMode('verses')}
                className={`min-h-[38px] rounded-xl text-xs font-bold transition-colors ${
                  searchMode === 'verses'
                    ? 'bg-white text-[#0d4f3c] shadow-sm'
                    : 'text-[#556b63]'
                }`}
              >
                بحث في الآيات (بدون نت)
              </button>
            </div>

            {searchMode === 'surahs' ? (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a7f77]" />
                  <input
                    type="search"
                    value={surahQuery}
                    onChange={(e) => setSurahQuery(e.target.value)}
                    placeholder="ابحث باسم السورة أو رقمها..."
                    className="h-10 w-full rounded-2xl bg-white pr-9 pl-3 text-xs text-[#172621] shadow-sm ring-1 ring-[#e2ebe7] focus:outline-none focus:ring-2 focus:ring-[#146c53]/40"
                  />
                </div>

                {loadingSurah && (
                  <div className="flex items-center justify-center gap-2 rounded-2xl bg-white py-5 text-xs font-semibold text-[#0d4f3c]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>جارٍ تحميل السورة وحفظها محلياً...</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2">
                  {filteredSurahs.map((s) => (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => void handleOpenSurah(s.number)}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3.5 py-3 text-right shadow-sm ring-1 ring-[#e4ece8] transition-colors hover:bg-[#f2f8f5]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eef5f2] text-xs font-bold tabular-nums text-[#0d4f3c]">
                          {s.number}
                        </span>
                        <div>
                          <p className="font-quran text-base font-bold text-[#0d4f3c]">
                            {s.name}
                          </p>
                          <p className="text-[10.5px] text-[#60766e]">
                            {s.revelationType} · {s.versesCount} آية
                          </p>
                        </div>
                      </div>
                      <span className="rounded-lg bg-[#faf4e4] px-2 py-0.5 text-[10px] font-bold text-[#7c5c12]">
                        فتح
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a7f77]" />
                  <input
                    type="search"
                    value={verseQuery}
                    onChange={(e) => setVerseQuery(e.target.value)}
                    placeholder="اكتب كلمة أو جزءاً من آية (بدون تشكيل)..."
                    className="h-10 w-full rounded-2xl bg-white pr-9 pl-3 text-xs text-[#172621] shadow-sm ring-1 ring-[#e2ebe7] focus:outline-none focus:ring-2 focus:ring-[#146c53]/40"
                  />
                </div>

                {cachedCount === 0 && (
                  <p className="rounded-2xl bg-[#faf4e4] p-3 text-xs font-medium text-[#735512]">
                    حمّل المصحف الكامل من الزر بالأعلى لتتمكن من البحث في جميع الآيات بدون إنترنت.
                  </p>
                )}

                {searching && (
                  <p className="text-center text-xs text-[#556b63]">
                    جارٍ البحث في الآيات المحفوظة...
                  </p>
                )}

                <div className="space-y-2">
                  {searchHits.map((hit) => (
                    <button
                      key={`${hit.surahNumber}:${hit.ayahNumber}`}
                      type="button"
                      onClick={() =>
                        setSelectedVerse({
                          surahNumber: hit.surahNumber,
                          surahName: hit.surahName,
                          verse: {
                            numberInSurah: hit.ayahNumber,
                            text: hit.text,
                            tafsir: hit.tafsir,
                            page: hit.page,
                          },
                        })
                      }
                      className="block w-full rounded-2xl bg-white p-3.5 text-right shadow-sm ring-1 ring-[#e4ece8]"
                    >
                      <p className="text-[10.5px] font-bold text-[#8c6918]">
                        {hit.surahName} · الآية {hit.ayahNumber}
                        {hit.page ? ` · ص ${hit.page}` : ''}
                      </p>
                      <p className="mt-1 font-quran text-base leading-loose text-[#102c23]">
                        {hit.text}
                      </p>
                    </button>
                  ))}
                  {!searching &&
                    verseQuery.trim().length >= 2 &&
                    searchHits.length === 0 &&
                    cachedCount > 0 && (
                      <p className="rounded-2xl bg-white p-4 text-center text-xs text-[#60766e]">
                        لا توجد نتائج مطابقة في السور المحفوظة حالياً.
                      </p>
                    )}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Active Surah Reading View */
          <div className="space-y-3">
            <div className="rounded-3xl bg-[#fbf8f1] p-4 ring-1 ring-[#eadfbe]">
              <p className="text-center font-quran text-lg font-bold text-[#0d4f3c]">
                {activeSurah.name}
              </p>
              <p className="mt-0.5 text-center text-[11px] text-[#7a5d17]">
                {activeSurah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} ·{' '}
                {activeSurah.numberOfAyahs} آية · اضغط على أي آية لعرض التفسير ومعاني الكلمات وسبب النزول
              </p>

              <div className="mt-4 space-y-2.5">
                {activeSurah.verses.map((v) => (
                  <button
                    key={v.numberInSurah}
                    type="button"
                    onClick={() =>
                      setSelectedVerse({
                        surahNumber: activeSurah.number,
                        surahName: activeSurah.name,
                        verse: v,
                      })
                    }
                    className="block w-full rounded-2xl bg-white/85 px-3.5 py-3 text-right transition-colors hover:bg-white hover:ring-1 hover:ring-[#146c53]/40"
                  >
                    <p className="font-quran text-xl leading-[2.1] text-[#102c23]">
                      {v.text}{' '}
                      <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#c49a3a]/20 px-1.5 text-[11px] font-bold text-[#7c5c12]">
                        {v.numberInSurah}
                      </span>
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Verse Detail Bottom Sheet (Tafsir + Word Meanings + Asbab al-Nuzul + Daily Wird +/-) */}
      {selectedVerse && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-[#0a2920]/50 backdrop-blur-[2px]"
          onClick={() => setSelectedVerse(null)}
        >
          <div
            className="animate-sheet-up safe-area-bottom max-h-[82%] w-full overflow-y-auto rounded-t-[28px] bg-[#f8fbf9] px-5 pt-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#d0dcd6]" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-[#8c6918]">
                  {selectedVerse.surahName} · الآية{' '}
                  {selectedVerse.verse.numberInSurah}
                  {selectedVerse.verse.page
                    ? ` · صفحة ${selectedVerse.verse.page}`
                    : ''}
                </p>
                <p className="mt-1 font-quran text-lg leading-loose text-[#0d4f3c]">
                  {selectedVerse.verse.text}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVerse(null)}
                aria-label="إغلاق النافذة"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e8efec] text-[#455c54]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5 pb-4">
              {/* التفسير الميسر */}
              <div className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#e2ebe7]">
                <h4 className="text-xs font-bold text-[#0d4f3c]">
                  التفسير الميسر
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[#2c443c]">
                  {selectedVerse.verse.tafsir}
                </p>
              </div>

              {/* معاني الكلمات الغريبة */}
              <div className="rounded-2xl bg-[#fbf8f1] p-3.5 ring-1 ring-[#eadfbe]">
                <h4 className="text-xs font-bold text-[#7c5c12]">
                  معاني الكلمات في الآية
                </h4>
                {wordMeanings.length > 0 ? (
                  <ul className="mt-1.5 space-y-1.5 text-xs text-[#3b3421]">
                    {wordMeanings.map((wm) => (
                      <li key={wm.word}>
                        <span className="font-bold text-[#0d4f3c]">
                          {wm.word}:{' '}
                        </span>
                        {wm.meaning}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[11.5px] text-[#6d5d38]">
                    ألفاظ الآية واضحة ومفسَّرة ضمناً في التفسير الميسر أعلاه.
                  </p>
                )}
              </div>

              {/* سبب النزول إن وجد */}
              {asbabText && (
                <div className="rounded-2xl bg-[#edf6f2] p-3.5 ring-1 ring-[#cbe3d8]">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#0d4f3c]">
                    <Sparkles className="h-3.5 w-3.5 text-[#c49a3a]" />
                    <span>سبب النزول</span>
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#244237]">
                    {asbabText}
                  </p>
                </div>
              )}

              {/* تخصيص عدد صفحات الورد اليومي (+ و -) */}
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#e2ebe7]">
                <div>
                  <p className="text-xs font-bold text-[#0d4f3c]">
                    تخصيص صفحات الورد اليومي
                  </p>
                  <p className="text-[10.5px] text-[#60766e]">
                    اضبط هدفك اليومي بالصفحات (+ / -)
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDailyWirdPages(Math.max(1, dailyWirdPages - 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef4f1] text-[#0d4f3c]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[46px] text-center text-xs font-bold tabular-nums text-[#0d4f3c]">
                    {dailyWirdPages} ص
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDailyWirdPages(Math.min(40, dailyWirdPages + 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0d4f3c] text-white"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
