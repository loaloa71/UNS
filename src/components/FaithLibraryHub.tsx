import { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Headphones,
  HeartHandshake,
  Play,
  Scale,
  Sparkles,
  Tv,
  Video,
} from 'lucide-react';
import {
  COMMON_PRAYER_MISTAKES,
  FAITH_LIBRARY_BANNER,
  FaithSubSection,
  FIQH_CHAPTERS,
  FiqhChapterId,
  PRAYER_GUIDE_VIDEOS,
  PRAYER_STEPS,
  PRAYER_STEPS_IMAGE,
  TAZKIYAH_MEDIA,
  TAZKIYAH_PRACTICAL_STEPS,
} from '../data/faithLibraryData';
import { MutoonTajweedView } from './MutoonTajweedView';

interface FaithLibraryHubProps {
  onNotify?: (msg: string) => void;
}

const SUB_TABS: {
  id: FaithSubSection;
  label: string;
  shortDesc: string;
  Icon: typeof BookMarked;
}[] = [
  {
    id: 'mutoon',
    label: 'متون التجويد وشرحها',
    shortDesc: 'نصي، صوتي، وفيديو',
    Icon: BookMarked,
  },
  {
    id: 'fiqh',
    label: 'الفقه والمذاهب الأربعة',
    shortDesc: 'حسب الأبواب الفقهية',
    Icon: Scale,
  },
  {
    id: 'prayer_guide',
    label: 'دليل الصلاة الصحيحة',
    shortDesc: 'الخطوات وتجنب الأخطاء',
    Icon: Sparkles,
  },
  {
    id: 'tazkiyah',
    label: 'البودكاست الديني والتزكية',
    shortDesc: 'حلقات ورقائق عملية',
    Icon: HeartHandshake,
  },
];

export function FaithLibraryHub({ onNotify }: FaithLibraryHubProps) {
  const [subSection, setSubSection] = useState<FaithSubSection>('mutoon');

  // 2. Fiqh & Four Madhhabs state
  const [fiqhChapterId, setFiqhChapterId] = useState<FiqhChapterId>('taharah');
  const [expandedIssueId, setExpandedIssueId] = useState<string>('t1');

  // 3. Prayer Guide state
  const [guideTab, setGuideTab] = useState<'steps' | 'mistakes' | 'videos'>(
    'steps'
  );
  const [activePrayerVideoId, setActivePrayerVideoId] = useState<string | null>(
    null
  );

  // 4. Podcasts, Lectures & Tazkiyah state
  const [tazkiyahMode, setTazkiyahMode] = useState<'audio' | 'video'>('video');
  const [selectedMediaId, setSelectedMediaId] = useState(TAZKIYAH_MEDIA[0].id);
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);

  const activeFiqhChapter =
    FIQH_CHAPTERS.find((c) => c.id === fiqhChapterId) ?? FIQH_CHAPTERS[0];
  const selectedMedia =
    TAZKIYAH_MEDIA.find((m) => m.id === selectedMediaId) ?? TAZKIYAH_MEDIA[0];

  const toggleTazkiyahStep = (id: string) => {
    setCompletedStepIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Card for المكتبة والزاد الإيماني */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0d4f3c] text-white shadow-[0_12px_28px_-12px_rgba(13,79,60,0.38)]">
        <img
          src={FAITH_LIBRARY_BANNER}
          alt="المكتبة والزاد الإيماني"
          className="h-32 w-full object-cover opacity-80"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09382b]/95 via-[#0d4f3c]/60 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-4">
          <h2 className="text-lg font-bold text-white">
            المكتبة والزاد الإيماني
          </h2>
          <p className="mt-0.5 text-xs text-white/85">
            متون التجويد · الفقه والمذاهب الأربعة · دليل الصلاة الصحيحة · البودكاست والتزكية
          </p>
        </div>
      </section>

      {/* Final 2x2 Grid Navigation for the 4 Exact Sub-Sections */}
      <div className="grid grid-cols-2 gap-2.5">
        {SUB_TABS.map(({ id, label, shortDesc, Icon }) => {
          const active = subSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubSection(id)}
              className={`flex flex-col items-start gap-1.5 rounded-2xl p-3 text-right transition-all ${
                active
                  ? 'bg-gradient-to-bl from-[#0d4f3c] to-[#146c53] text-white shadow-[0_10px_20px_-12px_rgba(13,79,60,0.5)] ring-1 ring-[#c49a3a]/40'
                  : 'bg-white text-[#172621] shadow-sm ring-1 ring-[#e4ece8] hover:bg-[#f4f9f6]'
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  active
                    ? 'bg-[#e4c678]/20 text-[#f3dc9a]'
                    : 'bg-[#edf5f1] text-[#146c53]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold leading-tight">{label}</p>
                <p
                  className={`mt-0.5 text-[10.5px] ${
                    active ? 'text-white/80' : 'text-[#62776f]'
                  }`}
                >
                  {shortDesc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* 1. متون التجويد وشرحها (نصي، صوتي، وفيديو) */}
      {subSection === 'mutoon' && <MutoonTajweedView onNotify={onNotify} />}

      {/* 2. الفقه والمذاهب الأربعة */}
      {subSection === 'fiqh' && (
        <section className="space-y-3">
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[#e9f0ed] p-1">
            {FIQH_CHAPTERS.map((ch) => {
              const active = ch.id === fiqhChapterId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setFiqhChapterId(ch.id);
                    setExpandedIssueId(ch.issues[0]?.id ?? '');
                  }}
                  className={`min-h-[38px] rounded-xl text-xs font-bold transition-colors ${
                    active
                      ? 'bg-white text-[#0d4f3c] shadow-sm'
                      : 'text-[#566b63] hover:text-[#0d4f3c]'
                  }`}
                >
                  {ch.title}
                </button>
              );
            })}
          </div>

          <p className="px-1 text-xs font-medium text-[#566b63]">
            {activeFiqhChapter.subtitle}
          </p>

          <div className="space-y-2.5">
            {activeFiqhChapter.issues.map((issue) => {
              const open = expandedIssueId === issue.id;
              return (
                <article
                  key={issue.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#e4ece8]"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedIssueId(open ? '' : issue.id)}
                    className="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-right"
                  >
                    <h3 className="text-xs font-bold text-[#0d4f3c]">
                      {issue.question}
                    </h3>
                    {open ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#146c53]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#6a7f77]" />
                    )}
                  </button>

                  {open && (
                    <div className="grid grid-cols-1 gap-2 border-t border-[#edf3f0] bg-[#fafcfb] p-3.5 sm:grid-cols-2">
                      {(
                        [
                          {
                            label: 'الحنفية',
                            text: issue.hanafi,
                            color: 'border-r-[#146c53]',
                          },
                          {
                            label: 'المالكية',
                            text: issue.maliki,
                            color: 'border-r-[#c49a3a]',
                          },
                          {
                            label: 'الشافعية',
                            text: issue.shafii,
                            color: 'border-r-[#2d6a87]',
                          },
                          {
                            label: 'الحنابلة',
                            text: issue.hanbali,
                            color: 'border-r-[#7c4d3e]',
                          },
                        ] as const
                      ).map((m) => (
                        <div
                          key={m.label}
                          className={`rounded-xl border border-[#e6eeea] border-r-4 ${m.color} bg-white p-2.5`}
                        >
                          <p className="text-[11px] font-bold text-[#0d4f3c]">
                            {m.label}
                          </p>
                          <p className="mt-1 text-[11.5px] leading-relaxed text-[#354c44]">
                            {m.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. دليل الصلاة الصحيحة وتجنب الأخطاء الشائعة */}
      {subSection === 'prayer_guide' && (
        <section className="space-y-3">
          {/* Illustrated RTL prayer postures banner */}
          <div className="overflow-hidden rounded-3xl bg-[#fbf8f1] p-2.5 shadow-sm ring-1 ring-[#e6d9b5]">
            <img
              src={PRAYER_STEPS_IMAGE}
              alt="رسوم توضيحية لخطوات الصلاة: القيام، الركوع، السجود، التشهد"
              className="w-full -scale-x-100 rounded-2xl object-cover"
            />
            <div className="mt-2 grid grid-cols-4 text-center text-[10.5px] font-bold text-[#0d4f3c]">
              <span>١. القيام</span>
              <span>٢. الركوع</span>
              <span>٣. السجود</span>
              <span>٤. التشهد</span>
            </div>
          </div>

          {/* Internal switcher */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#e9f0ed] p-1">
            {(
              [
                { id: 'steps', label: 'الخطوات بالترتيب' },
                { id: 'mistakes', label: 'أخطاء شائعة' },
                { id: 'videos', label: 'فيديوهات شرح' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGuideTab(t.id)}
                className={`min-h-[38px] rounded-xl text-[11px] font-bold transition-colors ${
                  guideTab === t.id
                    ? 'bg-white text-[#0d4f3c] shadow-sm'
                    : 'text-[#566b63] hover:text-[#0d4f3c]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {guideTab === 'steps' && (
            <div className="space-y-2.5">
              {PRAYER_STEPS.map((step) => (
                <article
                  key={step.order}
                  className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#e4ece8]"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#0d4f3c] text-xs font-bold text-[#f3dc9a]">
                      {step.order}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xs font-bold text-[#0d4f3c]">
                        {step.title}
                      </h3>
                      <p className="mt-1 inline-block rounded-lg bg-[#faf4e4] px-2.5 py-1 font-quran text-xs font-bold text-[#7a5b14]">
                        {step.dhikr}
                      </p>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#455c54]">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {guideTab === 'mistakes' && (
            <div className="space-y-2.5">
              {COMMON_PRAYER_MISTAKES.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#f2d0cb] bg-[#fff8f7] p-3.5"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#b43728]"
                      aria-hidden="true"
                    />
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-bold text-[#8c271c]">
                        {item.mistake}
                      </h3>
                      <p className="text-[11.5px] leading-relaxed text-[#1d4537]">
                        <span className="font-bold text-[#0d4f3c]">
                          الصواب:{' '}
                        </span>
                        {item.correction}
                      </p>
                      <p className="text-[10.5px] font-medium text-[#6f5721]">
                        {item.evidenceNote}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {guideTab === 'videos' && (
            <div className="space-y-3">
              {PRAYER_GUIDE_VIDEOS.map((vid) => {
                const open = activePrayerVideoId === vid.id;
                return (
                  <article
                    key={vid.id}
                    className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#e4ece8]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setActivePrayerVideoId(open ? null : vid.id)
                      }
                      className="flex w-full items-center justify-between gap-3 p-3.5 text-right"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef6f2] text-[#0d4f3c]">
                          <Video className="h-4.5 w-4.5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#0d4f3c]">
                            {vid.title}
                          </p>
                          <p className="mt-0.5 text-[10.5px] text-[#62776f]">
                            {vid.speaker} · {vid.duration}
                          </p>
                        </div>
                      </div>
                      <span className="whitespace-nowrap rounded-lg bg-[#0d4f3c] px-2.5 py-1 text-[10.5px] font-bold text-white">
                        {open ? 'إخفاء' : 'مشاهدة'}
                      </span>
                    </button>
                    {open && (
                      <div className="aspect-video w-full border-t border-[#e7efeb] bg-black">
                        <iframe
                          title={vid.title}
                          src={`https://www.youtube.com/embed/${vid.youtubeId}`}
                          className="h-full w-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 4. البودكاست الديني والتزكية (صوتي ومرئي + خطوات التقرب إلى الله) */}
      {subSection === 'tazkiyah' && (
        <section className="space-y-3">
          {/* Active integrated media player */}
          <article className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[#e4ece8]">
            <div className="flex items-center justify-between gap-2 border-b border-[#edf3f0] px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#0d4f3c]">
                  {selectedMedia.title}
                </p>
                <p className="text-[10.5px] text-[#62776f]">
                  {selectedMedia.speaker} · {selectedMedia.duration}
                </p>
              </div>
              <div className="flex shrink-0 gap-1 rounded-xl bg-[#eef4f1] p-0.5">
                <button
                  type="button"
                  onClick={() => setTazkiyahMode('video')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                    tazkiyahMode === 'video'
                      ? 'bg-[#0d4f3c] text-white'
                      : 'text-[#566b63]'
                  }`}
                >
                  <Tv className="h-3 w-3" aria-hidden="true" />
                  <span>فيديو</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTazkiyahMode('audio')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                    tazkiyahMode === 'audio'
                      ? 'bg-[#0d4f3c] text-white'
                      : 'text-[#566b63]'
                  }`}
                >
                  <Headphones className="h-3 w-3" aria-hidden="true" />
                  <span>صوت</span>
                </button>
              </div>
            </div>

            {tazkiyahMode === 'video' && selectedMedia.youtubeId ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  title={selectedMedia.title}
                  src={`https://www.youtube.com/embed/${selectedMedia.youtubeId}`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3.5">
                <img
                  src={selectedMedia.thumbnail}
                  alt={selectedMedia.title}
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] leading-relaxed text-[#455c54]">
                    {selectedMedia.summary}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onNotify?.(
                          'يمكنك التبديل لوضع الفيديو للمشاهدة الفورية أو الاستماع المباشر.'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#146c53] px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>تشغيل صوتي</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </article>

          {/* Episode List */}
          <div className="space-y-2">
            {TAZKIYAH_MEDIA.map((ep) => {
              const active = ep.id === selectedMediaId;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => setSelectedMediaId(ep.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-right transition-colors ${
                    active
                      ? 'bg-[#eaf5f0] ring-1 ring-[#146c53]/40'
                      : 'bg-white shadow-sm ring-1 ring-[#e4ece8] hover:bg-[#f6faf8]'
                  }`}
                >
                  <img
                    src={ep.thumbnail}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0d4f3c]">
                      {ep.title}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-[#62776f]">
                      {ep.speaker} · {ep.duration}
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#faf4e4] px-2 py-0.5 text-[10px] font-bold text-[#7c5c12]">
                    {ep.kind === 'podcast' ? 'بودكاست' : 'محاضرة'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Practical Tazkiyah steps */}
          <div className="rounded-3xl bg-[#fbf8f1] p-4 ring-1 ring-[#e6d9b5]">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#0d4f3c]">
              <HeartHandshake
                className="h-4 w-4 text-[#c49a3a]"
                aria-hidden="true"
              />
              <span>خطوات عملية للتقرب إلى الله (رقائق وتزكية)</span>
            </h3>
            <div className="mt-3 space-y-2">
              {TAZKIYAH_PRACTICAL_STEPS.map((st) => {
                const done = completedStepIds.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleTazkiyahStep(st.id)}
                    className={`flex w-full items-start gap-2.5 rounded-2xl p-3 text-right transition-colors ${
                      done
                        ? 'bg-[#e7f3ee]'
                        : 'bg-white ring-1 ring-[#e9dec0]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#146c53]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#b79a52]"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-xs font-bold ${
                            done
                              ? 'text-[#0d4f3c] line-through opacity-80'
                              : 'text-[#0d4f3c]'
                          }`}
                        >
                          {st.title}
                        </p>
                        <span className="shrink-0 rounded-md bg-[#faf4e4] px-1.5 py-0.5 text-[9.5px] font-bold text-[#7c5c12]">
                          {st.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#50665e]">
                        {st.action}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
