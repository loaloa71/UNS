import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  BookOpenText,
  ChevronDown,
  ChevronUp,
  GitCompareArrows,
  GraduationCap,
  HeartHandshake,
  Languages,
  Library,
  ScrollText,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ActiveAudioTrack, HadithGrade, HadithItem } from '../types';
import { HADITH_TRANSLATIONS } from '../data/i18n';
import {
  KNOW_YOUR_RELIGION_CARDS,
  ReligionLessonItem,
} from '../data/sunnahAndReligion';
import { SeerahEpisode, SeerahSeries } from '../data/seerahData';
import { SeerahView } from './SeerahView';
import {
  TAJWEED_STUDY_BANNER,
  TajweedMediaLesson,
} from '../data/tajweedData';
import { TajweedLibraryView } from './TajweedLibraryView';
import { MutashabihatView } from './MutashabihatView';
import { FaithLibraryHub } from './FaithLibraryHub';
import { StoriesLibraryView } from './StoriesLibraryView';
import { IslamicBooksView } from './IslamicBooksView';

interface LibraryHadithViewProps {
  hadiths: HadithItem[];
  savedHadithIds: string[];
  onToggleSaveHadith: (id: string) => void;
  showTranslationsByDefault?: boolean;
  activeTrack: ActiveAudioTrack | null;
  isPlaying: boolean;
  seerahBookmarkChapterId: string | null;
  onSaveSeerahBookmark: (chapterId: string) => void;
  listenedSeerahEpisodeIds: string[];
  onToggleSeerahListened: (episodeId: string) => void;
  onPlaySeerahEpisode: (series: SeerahSeries, episode: SeerahEpisode) => void;
  listenedTajweedIds: string[];
  onToggleTajweedListened: (lessonId: string) => void;
  onPlayTajweedLesson: (lesson: TajweedMediaLesson) => void;
  onNotify?: (msg: string) => void;
}

const BANNER_URL = '/src/assets/images/library_calm_banner_1798642498045.jpg';

const GRADE_FILTERS: { id: 'all' | 'saved' | HadithGrade; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'sahih', label: 'صحيح' },
  { id: 'hasan', label: 'حسن' },
  { id: 'daif', label: 'ضعيف' },
  { id: 'saved', label: 'المحفوظة' },
];

const RELIGION_FILTERS: {
  id: 'all' | ReligionLessonItem['category'];
  label: string;
}[] = [
  { id: 'all', label: 'الكل' },
  { id: 'aqidah', label: 'العقيدة' },
  { id: 'fiqh', label: 'الفقه الميسر' },
  { id: 'seerah', label: 'السيرة النبوية' },
  { id: 'manners', label: 'أخلاق المسلم' },
];

const GRADE_BADGE_STYLES: Record<HadithGrade, string> = {
  sahih: 'bg-[#e6f5ee] text-[#0c5d41] ring-1 ring-[#a7dfc4]',
  hasan: 'bg-[#fef5db] text-[#8f6208] ring-1 ring-[#ecd28a]',
  daif: 'bg-[#fdeceb] text-[#a02c22] ring-1 ring-[#f2c1bc]',
};

export function LibraryHadithView({
  hadiths,
  savedHadithIds,
  onToggleSaveHadith,
  showTranslationsByDefault = false,
  activeTrack,
  isPlaying,
  seerahBookmarkChapterId,
  onSaveSeerahBookmark,
  listenedSeerahEpisodeIds,
  onToggleSeerahListened,
  onPlaySeerahEpisode,
  listenedTajweedIds,
  onToggleTajweedListened,
  onPlayTajweedLesson,
  onNotify,
}: LibraryHadithViewProps) {
  const [section, setSection] = useState<
    | 'faith_hub'
    | 'stories'
    | 'books'
    | 'hadith'
    | 'religion'
    | 'seerah'
    | 'tajweed'
    | 'mutashabihat'
  >('faith_hub');
  const [gradeFilter, setGradeFilter] = useState<'all' | 'saved' | HadithGrade>(
    'all'
  );
  const [religionFilter, setReligionFilter] = useState<
    'all' | ReligionLessonItem['category']
  >('all');
  const [query, setQuery] = useState('');
  const [expandedIsnadIds, setExpandedIsnadIds] = useState<string[]>([]);
  const [expandedLessonIds, setExpandedLessonIds] = useState<string[]>([
    KNOW_YOUR_RELIGION_CARDS[0].id,
  ]);
  const [translatedIds, setTranslatedIds] = useState<string[]>([]);

  const normalizedQuery = query.trim().toLowerCase();

  const toggleIsnad = (id: string) => {
    setExpandedIsnadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleLesson = (id: string) => {
    setExpandedLessonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleTranslation = (id: string) => {
    setTranslatedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredHadiths = hadiths.filter((item) => {
    const matchesGrade =
      gradeFilter === 'all'
        ? true
        : gradeFilter === 'saved'
          ? savedHadithIds.includes(item.id)
          : item.grade === gradeFilter;

    if (!matchesGrade) return false;
    if (!normalizedQuery) return true;
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.text.toLowerCase().includes(normalizedQuery) ||
      item.narrator.toLowerCase().includes(normalizedQuery) ||
      item.source.toLowerCase().includes(normalizedQuery) ||
      item.isnad.toLowerCase().includes(normalizedQuery) ||
      item.gradeLabel.toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredLessons = KNOW_YOUR_RELIGION_CARDS.filter((item) => {
    const matchesCat =
      religionFilter === 'all' || item.category === religionFilter;
    if (!matchesCat) return false;
    if (!normalizedQuery) return true;
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.summary.toLowerCase().includes(normalizedQuery) ||
      item.categoryLabel.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="space-y-4">
      {/* Calm Library Banner (hidden for faith_hub, stories, and books since they have custom banners) */}
      {section !== 'faith_hub' && section !== 'stories' && section !== 'books' && (
        <div className="relative overflow-hidden rounded-3xl bg-[#184b3c] text-white shadow-[0_10px_26px_-12px_rgba(13,79,60,0.3)]">
          <img
            src={
              section === 'tajweed' || section === 'mutashabihat'
                ? TAJWEED_STUDY_BANNER
                : BANNER_URL
            }
            alt={
              section === 'tajweed' || section === 'mutashabihat'
                ? 'مصحف مفتوح على حامل خشبي لدراسة التجويد والمتون'
                : 'صفحات كتاب مفتوح بجانب أغصان زيتون وإضاءة صباحية هادئة'
            }
            referrerPolicy="no-referrer"
            className="h-32 w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c3d2f]/92 via-[#0c3d2f]/48 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <h2 className="text-lg font-bold text-white">
              {section === 'hadith'
                ? 'موسوعة الأحاديث النبوية'
                : section === 'religion'
                  ? 'اعرف دينك'
                  : section === 'seerah'
                    ? 'السيرة النبوية الشريفة'
                    : section === 'tajweed'
                      ? 'أحكام التجويد ومخارج الحروف'
                      : 'متشابهات القرآن الكريم'}
            </h2>
            <p className="mt-0.5 text-xs text-white/85">
              {section === 'hadith'
                ? 'بالسند الكامل، الراوي، المصدر، وحكم المحدّث على الحديث'
                : section === 'religion'
                  ? 'دروس مبسّطة في العقيدة، الفقه الميسر، السيرة، وأخلاق المسلم'
                  : section === 'seerah'
                    ? 'أحداث السيرة مرتّبة زمنياً مع حفظ التقدّم وسلاسل صوتية مميزة'
                    : section === 'tajweed'
                      ? 'شروحات مصوّرة ومخارج الحروف مع دروس د. أيمن سويد والشيخ الحصري'
                      : 'مقارنة الآيات المتشابهة لفظياً وتلوين الفروق لتثبيت الحفظ'}
            </p>
          </div>
        </div>
      )}

      {/* Top Scrollable Segmented Tabs */}
      <div className="flex gap-1 overflow-x-auto mobile-scroll rounded-2xl bg-[#e9f0ed] p-1">
        <button
          type="button"
          onClick={() => setSection('faith_hub')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            section === 'faith_hub'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <HeartHandshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>الزاد الإيماني</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('stories')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            section === 'stories'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <BookOpenText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>قصص وسير</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('books')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            section === 'books'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Library className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>موسوعة الكتب</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('hadith')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            section === 'hadith'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>الأحاديث</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('religion')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            section === 'religion'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>اعرف دينك</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('seerah')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            section === 'seerah'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <ScrollText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>السيرة</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('tajweed')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            section === 'tajweed'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>التجويد</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('mutashabihat')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            section === 'mutashabihat'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <GitCompareArrows className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>المتشابهات</span>
        </button>
      </div>

      {/* Search (for Hadith & Know Your Religion) */}
      {(section === 'hadith' || section === 'religion') && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6d827a]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              section === 'hadith'
                ? 'ابحث بنص الحديث، الراوي، المصدر، أو الحكم...'
                : 'ابحث في بطاقات العقيدة أو الفقه أو السيرة...'
            }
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
      )}

      {section === 'faith_hub' ? (
        <FaithLibraryHub onNotify={onNotify} />
      ) : section === 'stories' ? (
        <StoriesLibraryView onNotify={onNotify} />
      ) : section === 'books' ? (
        <IslamicBooksView onNotify={onNotify} />
      ) : section === 'mutashabihat' ? (
        <MutashabihatView />
      ) : section === 'tajweed' ? (
        <TajweedLibraryView
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          listenedLessonIds={listenedTajweedIds}
          onToggleListened={onToggleTajweedListened}
          onPlayLesson={onPlayTajweedLesson}
        />
      ) : section === 'seerah' ? (
        <SeerahView
          bookmarkedChapterId={seerahBookmarkChapterId}
          onSaveBookmark={onSaveSeerahBookmark}
          listenedEpisodeIds={listenedSeerahEpisodeIds}
          onToggleListened={onToggleSeerahListened}
          activeTrack={activeTrack}
          isPlaying={isPlaying}
          onPlayEpisode={onPlaySeerahEpisode}
        />
      ) : section === 'hadith' ? (
        <>
          {/* Grade Filter Tabs */}
          <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
            {GRADE_FILTERS.map((tab) => {
              const active = gradeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGradeFilter(tab.id)}
                  className={`min-h-[36px] shrink-0 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#146c53] text-white'
                      : 'bg-white text-[#415950] shadow-sm hover:bg-[#edf4f1]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p className="px-0.5 text-xs text-[#566b63] tabular-nums">
            عرض {filteredHadiths.length} من {hadiths.length} حديث
          </p>

          {/* Hadith Cards */}
          {filteredHadiths.length === 0 ? (
            <div className="rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
              <p className="text-sm font-semibold text-[#172621]">
                لا توجد نتائج مطابقة
              </p>
              <p className="mt-1 text-xs text-[#566b63]">
                جرّب تغيير عبارة البحث أو اختيار درجة حديث أخرى.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredHadiths.map((item) => {
                const saved = savedHadithIds.includes(item.id);
                const isnadOpen = expandedIsnadIds.includes(item.id);
                const trans = HADITH_TRANSLATIONS[item.id];
                const showTrans =
                  !!trans &&
                  (showTranslationsByDefault || translatedIds.includes(item.id));

                return (
                  <article
                    key={item.id}
                    className="rounded-3xl bg-white p-4 shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]"
                  >
                    {/* Header: Title + Grade Badge + Translate + Bookmark */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#0d4f3c]">
                          {item.title}
                        </h3>
                        <span
                          className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-bold ${GRADE_BADGE_STYLES[item.grade]}`}
                        >
                          {item.gradeLabel}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {trans && !showTranslationsByDefault && (
                          <button
                            type="button"
                            onClick={() => toggleTranslation(item.id)}
                            aria-label="الترجمة والنطق اللاتيني"
                            className={`flex h-9 items-center gap-1 rounded-xl px-2 text-[11px] font-semibold transition-colors ${
                              translatedIds.includes(item.id)
                                ? 'bg-[#e9f3ef] text-[#0d4f3c]'
                                : 'bg-[#f3f7f5] text-[#566b63] hover:bg-[#e5eeea]'
                            }`}
                          >
                            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>EN</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleSaveHadith(item.id)}
                          aria-label={saved ? 'إزالة من المحفوظة' : 'حفظ الحديث'}
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            saved
                              ? 'bg-[#faf4e4] text-[#b08624]'
                              : 'bg-[#f3f7f5] text-[#6a7f77] hover:bg-[#e5eeea]'
                          }`}
                        >
                          <Bookmark
                            className="h-4 w-4"
                            fill={saved ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {/* Hadith Text */}
                    <p
                      dir="rtl"
                      className="mt-3 font-quran text-[20px] leading-[1.9] text-[#172621]"
                    >
                      {item.text}
                    </p>

                    {/* Translation & Transliteration */}
                    {showTrans && (
                      <div
                        dir="ltr"
                        className="mt-2.5 space-y-1 rounded-2xl bg-[#f7faf8] px-3.5 py-2.5 text-left ring-1 ring-[#e4ede8]"
                      >
                        <p className="text-[11px] font-medium italic text-[#146c53]">
                          {trans.transliteration}
                        </p>
                        <p className="text-xs leading-relaxed text-[#394f47]">
                          {trans.translation}
                        </p>
                      </div>
                    )}

                    {/* Structured Metadata */}
                    <dl className="mt-3 space-y-1 border-t border-[#eef3f0] pt-3 text-xs">
                      <div className="flex items-baseline gap-1.5">
                        <dt className="shrink-0 font-semibold text-[#566b63]">
                          الراوي:
                        </dt>
                        <dd className="text-[#172621]">{item.narrator}</dd>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <dt className="shrink-0 font-semibold text-[#566b63]">
                          المصدر:
                        </dt>
                        <dd className="text-[#172621]">{item.source}</dd>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <dt className="shrink-0 font-semibold text-[#566b63]">
                          حكم المحدّث:
                        </dt>
                        <dd className="text-[#3f574f]">{item.scholar}</dd>
                      </div>
                    </dl>

                    {/* Collapsible Full Isnad */}
                    <div className="mt-3 border-t border-[#f0f4f2] pt-2.5">
                      <button
                        type="button"
                        onClick={() => toggleIsnad(item.id)}
                        aria-expanded={isnadOpen}
                        className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#f4f8f6] px-3 py-2 text-xs font-semibold text-[#0d4f3c] transition-colors hover:bg-[#e8f2ed]"
                      >
                        <span>عرض السند كاملاً</span>
                        {isnadOpen ? (
                          <ChevronUp
                            className="h-4 w-4 text-[#146c53]"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-4 w-4 text-[#146c53]"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {isnadOpen && (
                        <div className="mt-2 rounded-xl bg-[#fafcf9] px-3 py-2.5 text-xs leading-relaxed text-[#394f47] ring-1 ring-[#e4ede8]">
                          {item.isnad}
                        </div>
                      )}
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-[#566b63]">
                      {item.reflection}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Section 2: Know Your Religion (اعرف دينك) */
        <>
          <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
            {RELIGION_FILTERS.map((tab) => {
              const active = religionFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReligionFilter(tab.id)}
                  className={`min-h-[36px] shrink-0 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#146c53] text-white'
                      : 'bg-white text-[#415950] shadow-sm hover:bg-[#edf4f1]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            {filteredLessons.map((lesson) => {
              const open = expandedLessonIds.includes(lesson.id);
              return (
                <article
                  key={lesson.id}
                  className="overflow-hidden rounded-3xl bg-white p-4 shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]"
                >
                  <button
                    type="button"
                    onClick={() => toggleLesson(lesson.id)}
                    aria-expanded={open}
                    className="block w-full text-right"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#8c6a1c]">
                          {lesson.categoryLabel}
                        </p>
                        <h3 className="mt-0.5 text-sm font-bold text-[#0d4f3c]">
                          {lesson.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#566b63]">
                          {lesson.summary}
                        </p>
                      </div>
                      <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f3f7f5] text-[#146c53]">
                        {open ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </div>
                  </button>

                  {open && (
                    <div className="mt-3 space-y-2.5 border-t border-[#eef3f0] pt-3">
                      <ul className="space-y-2 text-xs leading-relaxed text-[#283c35]">
                        {lesson.details.map((line, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#146c53]"
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="rounded-2xl bg-[#faf4e4] px-3.5 py-2.5 text-xs font-medium text-[#705315]">
                        {lesson.keyTakeaway}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
