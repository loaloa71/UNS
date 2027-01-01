import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  GitCompareArrows,
  Lightbulb,
  Search,
  X,
} from 'lucide-react';
import {
  MUTASHABIHAT_GROUPS,
  MutashabihatGroup,
} from '../data/mutashabihatData';
import { normalizeArabic } from '../utils/mp3quranApi';

const SURAH_FILTERS = [
  'الكل',
  'سورة الفاتحة',
  'سورة البقرة',
  'آية الكرسي',
  'سورة الإسراء',
  'سورة التوبة',
  'سورة الإخلاص',
  'المعوذتان',
] as const;

export function MutashabihatComparisonCard({
  group,
  compact = false,
}: {
  group: MutashabihatGroup;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div className="space-y-2">
        {group.verses.map((v, idx) => {
          const words = v.text.split(/\s+/).filter(Boolean);
          return (
            <div
              key={`${group.id}-${idx}`}
              className="rounded-2xl bg-[#f7faf8] px-3.5 py-2.5 ring-1 ring-[#e2ebe7]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#0d4f3c]">
                  سورة {v.surahName}
                </span>
                <span className="rounded-lg bg-[#faf4e4] px-2 py-0.5 text-[10.5px] font-bold text-[#8c6a1c] tabular-nums">
                  آية {v.ayahNumber}
                </span>
              </div>

              <p
                dir="rtl"
                className={`mt-1.5 font-uthmani leading-[2.05] text-[#172621] ${
                  compact ? 'text-[17px]' : 'text-[19px]'
                }`}
              >
                {words.map((word, wIdx) => {
                  const isDiff = v.diffWordIndices.includes(wIdx);
                  return (
                    <span
                      key={`${idx}-${wIdx}`}
                      className={
                        isDiff
                          ? 'mx-0.5 inline rounded-md bg-[#fdeceb] px-1 py-0.5 font-bold text-[#b42318]'
                          : 'mx-0.5'
                      }
                    >
                      {word}{' '}
                    </span>
                  );
                })}
              </p>
            </div>
          );
        })}
      </div>

      {/* Memorization Tip Box */}
      <div className="flex items-start gap-2 rounded-2xl bg-[#faf4e4] px-3.5 py-2.5 text-xs leading-relaxed text-[#705315] ring-1 ring-[#e6d5a3]">
        <Lightbulb
          className="mt-0.5 h-4 w-4 shrink-0 text-[#b08624]"
          aria-hidden="true"
        />
        <div>
          <span className="font-bold">ضابط الحفظ: </span>
          {group.tip}
        </div>
      </div>
    </div>
  );
}

export function MutashabihatView() {
  const [query, setQuery] = useState('');
  const [surahFilter, setSurahFilter] = useState<string>('الكل');
  const [expandedIds, setExpandedIds] = useState<string[]>([
    MUTASHABIHAT_GROUPS[0].id,
  ]);

  const toggleGroup = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredGroups = useMemo(() => {
    const q = normalizeArabic(query);
    return MUTASHABIHAT_GROUPS.filter((group) => {
      if (surahFilter !== 'الكل' && group.primarySurah !== surahFilter) {
        return false;
      }
      if (!q) return true;
      const inTitle = normalizeArabic(group.title).includes(q);
      const inPrimary = normalizeArabic(group.primarySurah).includes(q);
      const inTip = normalizeArabic(group.tip).includes(q);
      const inVerses = group.verses.some(
        (v) =>
          normalizeArabic(v.text).includes(q) ||
          normalizeArabic(v.surahName).includes(q)
      );
      return inTitle || inPrimary || inTip || inVerses;
    });
  }, [query, surahFilter]);

  return (
    <div className="space-y-3.5">
      {/* Instant Search */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6d827a]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث بلفظ الآية أو اسم السورة..."
          className="h-11 w-full rounded-2xl bg-white pr-10 pl-9 text-sm text-[#172621] shadow-sm placeholder:text-[#8ea19a] focus:outline-none focus:ring-2 focus:ring-[#146c53]/30"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="مسح البحث"
            className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#6a7f77] hover:bg-[#f2f6f4]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Surah Filter Chips */}
      <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
        {SURAH_FILTERS.map((label) => {
          const active = surahFilter === label;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setSurahFilter(label)}
              className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#146c53] text-white'
                  : 'bg-white text-[#415950] shadow-sm hover:bg-[#edf4f1]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Legend + Result count */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="text-xs text-[#566b63] tabular-nums">
          عرض {filteredGroups.length} من {MUTASHABIHAT_GROUPS.length} متشابهة
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#fdeceb] px-2 py-0.5 text-[10.5px] font-semibold text-[#b42318]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#b42318]" aria-hidden="true" />
          الكلمات المختلفة
        </span>
      </div>

      {/* Groups List */}
      {filteredGroups.length === 0 ? (
        <div className="rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-[#172621]">
            لا توجد متشابهات مطابقة
          </p>
          <p className="mt-1 text-xs text-[#566b63]">
            جرّب البحث بكلمة قرآنية أخرى أو اختر «الكل».
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGroups.map((group) => {
            const isOpen = expandedIds.includes(group.id);
            return (
              <article
                key={group.id}
                className="overflow-hidden rounded-3xl bg-white p-4 shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-2.5 text-right"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e9f3ef] text-[#0d4f3c]">
                      <GitCompareArrows
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-uthmani text-[17px] font-bold leading-snug text-[#0d4f3c]">
                        {group.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-medium text-[#566b63] tabular-nums">
                        {group.primarySurah} · {group.verses.length} مواضع متشابهة
                      </p>
                    </div>
                  </div>
                  <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f3f7f5] text-[#146c53]">
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-3.5 border-t border-[#eef3f0] pt-3">
                    <MutashabihatComparisonCard group={group} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
