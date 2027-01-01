import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  Search,
  Square,
  Trash2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ArchiveAdhanResult,
  DEFAULT_FALLBACK_ADHAN_FILE,
  deleteDownloadedAdhan,
  downloadAdhanAudio,
  DownloadedAdhanRecord,
  formatAdhanLength,
  formatAdhanSize,
  getAllDownloadedAdhans,
  isCustomAdhanId,
  playCustomAdhanAudio,
  searchArchiveAdhan,
  stopCustomAdhanAudio,
} from '../utils/adhanArchiveService';

interface AdhanArchiveSearchPanelProps {
  muezzinId: string;
  onSelectMuezzin: (id: string, customTitle?: string) => void;
  onResetToDefault: () => void;
  onStopOtherPreview: () => void;
  onNotify: (msg: string) => void;
  activeCustomPreviewId: string | null;
  onChangeCustomPreviewId: (id: string | null) => void;
}

const QUICK_ADHAN_CHIPS = [
  'الحرم المكي',
  'المسجد النبوي',
  'المسجد الأقصى',
  'الحصري أذان',
];

export function AdhanArchiveSearchPanel({
  muezzinId,
  onSelectMuezzin,
  onResetToDefault,
  onStopOtherPreview,
  onNotify,
  activeCustomPreviewId,
  onChangeCustomPreviewId,
}: AdhanArchiveSearchPanelProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [results, setResults] = useState<ArchiveAdhanResult[]>([]);
  const [downloaded, setDownloaded] = useState<DownloadedAdhanRecord[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getAllDownloadedAdhans().then((rows) => {
      if (active) setDownloaded(rows);
    });
    return () => {
      active = false;
      stopCustomAdhanAudio();
    };
  }, []);

  const downloadedIds = new Set(downloaded.map((d) => d.id));

  const runSearch = async (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) {
      setSearchError('اكتب اسم مؤذن أو مسجد للبحث (حرفان على الأقل).');
      return;
    }
    setSearching(true);
    setHasSearched(true);
    setSearchError('');
    try {
      const items = await searchArchiveAdhan(clean);
      setResults(items);
      if (items.length === 0) {
        setSearchError('لم يُعثر على ملفات أذان بصيغة MP3 مطابقة لهذا البحث.');
      }
    } catch (err) {
      setResults([]);
      setSearchError(
        err instanceof Error
          ? err.message
          : 'تعذر البحث في Internet Archive الآن. تحقق من الاتصال بالإنترنت.'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const handlePreviewStream = (item: ArchiveAdhanResult) => {
    onStopOtherPreview();
    if (activeCustomPreviewId === item.id) {
      stopCustomAdhanAudio();
      onChangeCustomPreviewId(null);
      return;
    }
    onChangeCustomPreviewId(item.id);
    const localMatch = downloaded.find((d) => d.id === item.id);
    playCustomAdhanAudio(
      localMatch ? { blob: localMatch.blob } : { url: item.mp3Url },
      {
        onEnded: () => onChangeCustomPreviewId(null),
        onError: () => {
          onChangeCustomPreviewId(null);
          onNotify('تعذر تشغيل معاينة هذا الملف الصوتي الآن.');
        },
      }
    );
  };

  const handlePreviewOffline = (record: DownloadedAdhanRecord) => {
    onStopOtherPreview();
    if (activeCustomPreviewId === record.id) {
      stopCustomAdhanAudio();
      onChangeCustomPreviewId(null);
      return;
    }
    onChangeCustomPreviewId(record.id);
    playCustomAdhanAudio(
      { blob: record.blob },
      {
        onEnded: () => onChangeCustomPreviewId(null),
        onError: () => {
          onChangeCustomPreviewId(null);
          onNotify('تعذر تشغيل الملف الصوتي المحفوظ.');
        },
      }
    );
  };

  const handleDownloadAndSelect = async (item: ArchiveAdhanResult) => {
    const existing = downloaded.find((d) => d.id === item.id);
    if (existing) {
      onSelectMuezzin(existing.id, existing.title);
      return;
    }
    setDownloadingId(item.id);
    try {
      const saved = await downloadAdhanAudio(item);
      setDownloaded((prev) => [
        saved,
        ...prev.filter((d) => d.id !== saved.id),
      ]);
      onSelectMuezzin(saved.id, saved.title);
      onNotify(
        `تم تحميل «${saved.title}» محلياً وتعيينه صوتاً للأذان`
      );
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'تعذر تحميل ملف الأذان. جرّب تسجيلاً آخر.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (record: DownloadedAdhanRecord) => {
    if (activeCustomPreviewId === record.id) {
      stopCustomAdhanAudio();
      onChangeCustomPreviewId(null);
    }
    await deleteDownloadedAdhan(record.id);
    setDownloaded((prev) => prev.filter((d) => d.id !== record.id));
    if (muezzinId === record.id) {
      onResetToDefault();
    }
    onNotify(`تم حذف «${record.title}» من الهاتف`);
  };

  return (
    <div className="mt-3 space-y-3 border-t border-[#ebf1ee] pt-3">
      {/* Downloaded Custom Offline Voices */}
      {downloaded.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#0d4f3c]">
              <WifiOff className="h-3.5 w-3.5 text-[#146c53]" aria-hidden="true" />
              <span>أصوات الأذان المحمّلة على الهاتف (أوفلاين)</span>
            </p>
            <span className="text-[10px] font-semibold text-[#5e736b]">
              {downloaded.length}
            </span>
          </div>

          <ul className="divide-y divide-[#eef3f0] rounded-xl bg-[#f5faf7] px-2.5 py-1 ring-1 ring-[#dcebe3]">
            {downloaded.map((rec) => {
              const selected = muezzinId === rec.id;
              const playing = activeCustomPreviewId === rec.id;
              return (
                <li
                  key={rec.id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onSelectMuezzin(rec.id, rec.title)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-right"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        selected
                          ? 'border-[#146c53] bg-[#146c53] text-white'
                          : 'border-[#c4d3cb] bg-white'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 text-start">
                      <p
                        className={`truncate text-[11.5px] ${
                          selected
                            ? 'font-bold text-[#0d4f3c]'
                            : 'font-semibold text-[#172621]'
                        }`}
                      >
                        {rec.title}
                      </p>
                      <p className="truncate text-[10px] text-[#5e736b]">
                        {rec.creator} · أوفلاين
                        {rec.sizeBytes > 0 ? ` · ${formatAdhanSize(rec.sizeBytes)}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handlePreviewOffline(rec)}
                      aria-label={playing ? 'إيقاف المعاينة' : `معاينة ${rec.title}`}
                      className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[10.5px] font-semibold transition-colors ${
                        playing
                          ? 'bg-[#c49a3a] text-white'
                          : 'bg-white text-[#0d4f3c] ring-1 ring-[#d6e5dd] hover:bg-[#e7f2ec]'
                      }`}
                    >
                      {playing ? (
                        <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{playing ? 'إيقاف' : 'تجربة'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(rec)}
                      aria-label={`حذف ${rec.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8b4c4c] hover:bg-[#fae9e9]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {isCustomAdhanId(muezzinId) && (
            <p className="rounded-lg bg-[#faf5e7] px-2.5 py-1.5 text-[10px] leading-relaxed text-[#735613]">
              يُشغَّل الصوت المحمّل داخل شاشة الأذان الكاملة بدون إنترنت، بينما يبقى الصوت المدمج ({DEFAULT_FALLBACK_ADHAN_FILE}) خياراً احتياطياً مضموناً في إشعارات الخلفية.
            </p>
          )}
        </div>
      )}

      {/* Search Internet Archive */}
      <div>
        <p className="text-[11px] font-bold text-[#0d4f3c]">
          ابحث عن مؤذن أو مسجد عبر Internet Archive (MP3)
        </p>

        <form onSubmit={handleSubmit} className="mt-2 flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6a7f77]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="مثال: الحصري، ناصر القطامي، المسجد الأقصى..."
              className="h-9 w-full rounded-xl border border-[#d6e2dc] bg-[#f9fcfa] pr-8 pl-7 text-[11.5px] font-medium text-[#172621] placeholder:text-[#8ea19a] focus:border-[#146c53] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="مسح البحث"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  setSearchError('');
                  setHasSearched(false);
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-[#7a8f87] hover:text-[#172621]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={searching}
            className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-xl bg-[#0d4f3c] px-3 text-[11.5px] font-bold text-white transition-colors hover:bg-[#146c53] disabled:opacity-60"
          >
            {searching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <span>بحث</span>
            )}
          </button>
        </form>

        {/* Quick suggestions */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {QUICK_ADHAN_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setQuery(chip);
                void runSearch(chip);
              }}
              className="rounded-lg bg-[#edf4f1] px-2 py-1 text-[10px] font-semibold text-[#174637] transition-colors hover:bg-[#d8eae2]"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Status / Errors */}
        {searching && (
          <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl bg-[#f4f8f6] py-4 text-[11px] font-semibold text-[#475e56]">
            <Loader2 className="h-4 w-4 animate-spin text-[#146c53]" aria-hidden="true" />
            <span>جارٍ البحث عن تسجيلات الأذان (MP3)...</span>
          </div>
        )}

        {!searching && searchError && (
          <p className="mt-2 rounded-xl bg-[#faf3e8] px-3 py-2 text-[11px] font-medium text-[#7c5616]">
            {searchError}
          </p>
        )}

        {/* Results */}
        {!searching && hasSearched && results.length > 0 && (
          <ul className="mt-2.5 space-y-2">
            {results.map((item) => {
              const isSaved = downloadedIds.has(item.id);
              const isSelected = muezzinId === item.id;
              const isPreviewing = activeCustomPreviewId === item.id;
              const isDownloading = downloadingId === item.id;
              const metaParts = [
                item.creator,
                formatAdhanLength(item.durationSec),
                item.sizeBytes ? formatAdhanSize(item.sizeBytes) : '',
              ].filter(Boolean);

              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-[#e3ece7] bg-[#fafcfb] p-2.5"
                >
                  <p className="line-clamp-1 text-[11.5px] font-bold text-[#0d4f3c]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-[#5e736b]">
                    {metaParts.join(' · ')}
                  </p>

                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePreviewStream(item)}
                      className={`flex h-8 items-center justify-center gap-1 rounded-lg px-2.5 text-[10.5px] font-semibold transition-colors ${
                        isPreviewing
                          ? 'bg-[#c49a3a] text-white'
                          : 'bg-[#e8f2ee] text-[#0d4f3c] hover:bg-[#d5e9e1]'
                      }`}
                    >
                      {isPreviewing ? (
                        <>
                          <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>إيقاف</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>معاينة</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isDownloading}
                      onClick={() => void handleDownloadAndSelect(item)}
                      className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[10.5px] font-bold transition-colors disabled:opacity-65 ${
                        isSelected
                          ? 'bg-[#146c53] text-white'
                          : isSaved
                            ? 'bg-[#dff0e8] text-[#0d4f3c] hover:bg-[#cce6da]'
                            : 'bg-[#0d4f3c] text-white hover:bg-[#146c53]'
                      }`}
                    >
                      {isDownloading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>جارٍ التحميل...</span>
                        </>
                      ) : isSelected ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>مُعيّن للأذان (أوفلاين)</span>
                        </>
                      ) : isSaved ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>مُحمّل · تعيين</span>
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>تحميل وتعيين</span>
                        </>
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
