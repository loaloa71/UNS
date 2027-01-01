import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
} from 'lucide-react';
import { ActiveAudioTrack } from '../types';
import {
  SEERAH_CHAPTERS,
  SEERAH_SERIES,
  SeerahChapter,
  SeerahEpisode,
  SeerahSeries,
} from '../data/seerahData';

interface SeerahViewProps {
  bookmarkedChapterId: string | null;
  onSaveBookmark: (chapterId: string) => void;
  listenedEpisodeIds: string[];
  onToggleListened: (episodeId: string) => void;
  activeTrack: ActiveAudioTrack | null;
  isPlaying: boolean;
  onPlayEpisode: (series: SeerahSeries, episode: SeerahEpisode) => void;
}

export function SeerahView({
  bookmarkedChapterId,
  onSaveBookmark,
  listenedEpisodeIds,
  onToggleListened,
  activeTrack,
  isPlaying,
  onPlayEpisode,
}: SeerahViewProps) {
  const [subTab, setSubTab] = useState<'read' | 'audio'>('read');
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [openSeriesId, setOpenSeriesId] = useState<string>(SEERAH_SERIES[0].id);

  const activeChapter =
    SEERAH_CHAPTERS.find((c) => c.id === activeChapterId) ?? null;
  const bookmarkedChapter =
    SEERAH_CHAPTERS.find((c) => c.id === bookmarkedChapterId) ?? null;

  const renderReader = (chapter: SeerahChapter) => {
    const idx = SEERAH_CHAPTERS.findIndex((c) => c.id === chapter.id);
    const prevChapter = idx > 0 ? SEERAH_CHAPTERS[idx - 1] : null;
    const nextChapter =
      idx < SEERAH_CHAPTERS.length - 1 ? SEERAH_CHAPTERS[idx + 1] : null;
    const isSavedHere = bookmarkedChapterId === chapter.id;

    return (
      <div className="space-y-3.5">
        {/* Reader toolbar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveChapterId(null)}
            className="flex min-h-[38px] items-center gap-1 rounded-xl bg-white px-3 text-xs font-semibold text-[#172621] shadow-sm hover:bg-[#eef4f1]"
          >
            <ChevronRight className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
            <span>الفصول</span>
          </button>

          <button
            type="button"
            onClick={() => onSaveBookmark(chapter.id)}
            className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
              isSavedHere
                ? 'bg-[#c49a3a] text-white'
                : 'bg-[#faf4e4] text-[#8c6a1c] ring-1 ring-[#e6d6aa] hover:bg-[#f2e6c6]'
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={isSavedHere ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span>{isSavedHere ? 'موضعك المحفوظ' : 'حفظ مكان القراءة'}</span>
          </button>
        </div>

        {/* Storytelling Chapter Sheet */}
        <article className="rounded-3xl bg-[#fffdf8] p-5 shadow-[0_8px_26px_-12px_rgba(13,79,60,0.14)] ring-1 ring-[#ece3ce]">
          <p className="text-[11px] font-semibold text-[#8c6a1c]">
            الفصل {chapter.order} · {chapter.era} · {chapter.yearLabel}
          </p>
          <h3 className="mt-1.5 font-quran text-2xl font-bold leading-snug text-[#0d4f3c]">
            {chapter.title}
          </h3>

          <div className="mt-4 space-y-3.5 text-sm leading-[1.95] text-[#22342e]">
            {chapter.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="mt-4 rounded-2xl bg-[#f3f8f6] px-4 py-3 text-xs leading-relaxed text-[#0d4f3c]">
            <span className="font-bold">فائدة من السيرة: </span>
            {chapter.lesson}
          </div>
        </article>

        {/* Next / Previous chapter */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!prevChapter}
            onClick={() => prevChapter && setActiveChapterId(prevChapter.id)}
            className="flex min-h-[42px] items-center justify-center gap-1 rounded-2xl bg-white px-3 text-xs font-semibold text-[#172621] shadow-sm disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
            <span>السابق</span>
          </button>

          <button
            type="button"
            disabled={!nextChapter}
            onClick={() => nextChapter && setActiveChapterId(nextChapter.id)}
            className="flex min-h-[42px] items-center justify-center gap-1 rounded-2xl bg-[#146c53] px-3 text-xs font-semibold text-white shadow-sm disabled:opacity-40"
          >
            <span>الفصل التالي</span>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Sub-tabs: Reading Timeline vs Audio Series */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#e9f0ed] p-1">
        <button
          type="button"
          onClick={() => setSubTab('read')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            subTab === 'read'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>السيرة مقروءة</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('audio')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            subTab === 'audio'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>سلاسل وبودكاست</span>
        </button>
      </div>

      {subTab === 'read' ? (
        activeChapter ? (
          renderReader(activeChapter)
        ) : (
          <div className="space-y-3">
            {/* Saved Reading Position Banner */}
            {bookmarkedChapter && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#faf4e4] px-4 py-3 ring-1 ring-[#eadcb6]">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#8c6a1c]">
                    آخر موضع قراءة محفوظ
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-[#172621]">
                    {bookmarkedChapter.order}. {bookmarkedChapter.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveChapterId(bookmarkedChapter.id)}
                  className="shrink-0 rounded-xl bg-[#146c53] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0f5a44]"
                >
                  متابعة
                </button>
              </div>
            )}

            {/* Chronological Chapters Timeline */}
            <div className="overflow-hidden rounded-3xl bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]">
              <ul className="divide-y divide-[#eef3f0]">
                {SEERAH_CHAPTERS.map((chapter) => {
                  const isSaved = bookmarkedChapterId === chapter.id;
                  return (
                    <li key={chapter.id}>
                      <button
                        type="button"
                        onClick={() => setActiveChapterId(chapter.id)}
                        className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-right transition-colors hover:bg-[#f6faf8] active:bg-[#edf5f1]"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
                              isSaved
                                ? 'bg-[#c49a3a] text-white'
                                : 'bg-[#e9f3ef] text-[#0d4f3c]'
                            }`}
                          >
                            {chapter.order}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] text-[#788c84]">
                              {chapter.era} · {chapter.yearLabel}
                            </p>
                            <h4 className="mt-0.5 text-sm font-bold text-[#172621]">
                              {chapter.title}
                            </h4>
                            <p className="mt-0.5 line-clamp-1 text-xs text-[#566b63]">
                              {chapter.summary}
                            </p>
                          </div>
                        </div>

                        {isSaved && (
                          <Bookmark
                            className="mt-1 h-4 w-4 shrink-0 text-[#c49a3a]"
                            fill="currentColor"
                            aria-label="موضع محفوظ"
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )
      ) : (
        /* Audio Series & Podcasts */
        <div className="space-y-3">
          {SEERAH_SERIES.map((series) => {
            const expanded = openSeriesId === series.id;
            const listenedCount = series.episodes.filter((ep) =>
              listenedEpisodeIds.includes(ep.id)
            ).length;
            const pct = Math.round(
              (listenedCount / Math.max(1, series.episodes.length)) * 100
            );

            return (
              <section
                key={series.id}
                className="overflow-hidden rounded-3xl bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]"
              >
                <button
                  type="button"
                  onClick={() => setOpenSeriesId(expanded ? '' : series.id)}
                  className="flex w-full items-center justify-between gap-3 p-4 text-right transition-colors hover:bg-[#f7faf8]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0d4f3c] font-quran text-xl font-bold text-[#f2dfaa]">
                      {series.initials}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-[#0d4f3c]">
                        {series.title}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-[#566b63]">
                        {series.speaker} · {series.styleNote}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-[#8c6a1c] tabular-nums">
                        تم الاستماع إلى {listenedCount} من {series.episodes.length}{' '}
                        · {pct}٪
                      </p>
                    </div>
                  </div>
                </button>

                {expanded && (
                  <ul className="divide-y divide-[#eef3f0] border-t border-[#eef3f0] bg-[#fafcfb]">
                    {series.episodes.map((ep) => {
                      const isCurrent = activeTrack?.id === ep.id;
                      const playingNow = isCurrent && isPlaying;
                      const listened = listenedEpisodeIds.includes(ep.id);

                      return (
                        <li
                          key={ep.id}
                          className={`flex items-center justify-between gap-2 px-4 py-3 ${
                            isCurrent ? 'bg-[#eff7f3]' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onPlayEpisode(series, ep)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-right"
                          >
                            <span
                              aria-hidden="true"
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                                playingNow
                                  ? 'bg-[#c49a3a] text-white'
                                  : isCurrent
                                    ? 'bg-[#146c53] text-white'
                                    : 'bg-[#e9f3ef] text-[#0d4f3c]'
                              }`}
                            >
                              {playingNow ? (
                                <Pause className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Play className="h-3.5 w-3.5 fill-current translate-x-[-1px]" />
                              )}
                            </span>

                            <div className="min-w-0">
                              <p
                                className={`truncate text-xs font-semibold ${
                                  listened
                                    ? 'text-[#566b63]'
                                    : 'text-[#172621]'
                                }`}
                              >
                                {ep.title}
                              </p>
                              <p className="text-[11px] text-[#788c84] tabular-nums">
                                المدة {ep.durationLabel}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleListened(ep.id)}
                            aria-label={
                              listened
                                ? 'إزالة علامة الاستماع'
                                : 'تحديد الحلقة كمستمَع إليها'
                            }
                            className={`flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                              listened
                                ? 'bg-[#146c53] text-white'
                                : 'bg-white text-[#566b63] ring-1 ring-[#dce6e1] hover:bg-[#eef4f1]'
                            }`}
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>{listened ? 'مستمَع' : 'تمت؟'}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
