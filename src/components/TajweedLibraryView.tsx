import { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Headphones,
  Pause,
  Play,
  Video,
} from 'lucide-react';
import { ActiveAudioTrack } from '../types';
import {
  MAKHARIJ_ZONES,
  TAJWEED_MAKHARIJ_DIAGRAM,
  TAJWEED_MEDIA_LESSONS,
  TAJWEED_RULES,
  TajweedMediaLesson,
} from '../data/tajweedData';

interface TajweedLibraryViewProps {
  activeTrack: ActiveAudioTrack | null;
  isPlaying: boolean;
  listenedLessonIds: string[];
  onToggleListened: (lessonId: string) => void;
  onPlayLesson: (lesson: TajweedMediaLesson) => void;
}

export function TajweedLibraryView({
  activeTrack,
  isPlaying,
  listenedLessonIds,
  onToggleListened,
  onPlayLesson,
}: TajweedLibraryViewProps) {
  const [subTab, setSubTab] = useState<'rules' | 'media'>('rules');
  const [openRuleId, setOpenRuleId] = useState<string>(TAJWEED_RULES[0].id);

  return (
    <div className="space-y-4">
      {/* Two Sub-Tabs: Rules & Makharij | Video & Audio Lessons */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#e9f0ed] p-1">
        <button
          type="button"
          onClick={() => setSubTab('rules')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            subTab === 'rules'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>الشرح والمخارج</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('media')}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            subTab === 'media'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>دروس العلماء</span>
        </button>
      </div>

      {subTab === 'rules' ? (
        <div className="space-y-4">
          {/* Makharij Illustration Card */}
          <article className="overflow-hidden rounded-3xl bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]">
            <div className="bg-[#f8f5ec] px-3 pt-3">
              <img
                src={TAJWEED_MAKHARIJ_DIAGRAM}
                alt="رسم توضيحي لمخارج الحروف العربية الرئيسية"
                referrerPolicy="no-referrer"
                className="h-44 w-full rounded-2xl object-cover"
              />
            </div>

            <div className="p-4">
              <h3 className="text-sm font-bold text-[#0d4f3c]">
                خريطة مخارج الحروف الرئيسية
              </h3>
              <p className="mt-0.5 text-xs text-[#566b63]">
                تخرج جميع الحروف العربية من خمسة مخارج عامة رئيسية:
              </p>

              <ul className="mt-3 space-y-2">
                {MAKHARIJ_ZONES.map((zone) => (
                  <li
                    key={zone.id}
                    className="flex items-start gap-2.5 rounded-2xl bg-[#f7faf8] px-3 py-2.5"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: zone.color }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#172621]">
                        {zone.name}{' '}
                        <span className="font-medium text-[#566b63]">
                          · {zone.letters}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#566b63]">
                        {zone.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </article>

          {/* Simplified Tajweed Rules Accordion */}
          <div className="space-y-2.5">
            <h3 className="px-1 text-xs font-bold text-[#0d4f3c]">
              أهم أحكام التجويد الميسّرة
            </h3>

            {TAJWEED_RULES.map((rule) => {
              const isOpen = openRuleId === rule.id;
              return (
                <article
                  key={rule.id}
                  className="overflow-hidden rounded-3xl bg-white p-4 shadow-[0_6px_20px_-10px_rgba(13,79,60,0.1)]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenRuleId(isOpen ? '' : rule.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-2 text-right"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: rule.badgeColor }}
                      />
                      <span className="truncate text-sm font-bold text-[#0d4f3c]">
                        {rule.title}
                      </span>
                    </div>

                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f3f7f5] text-[#146c53]">
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-3 space-y-2.5 border-t border-[#eef3f0] pt-3">
                      <p className="text-xs leading-relaxed text-[#394f47]">
                        {rule.definition}
                      </p>

                      <div className="rounded-xl bg-[#f4f8f6] px-3 py-2 text-xs">
                        <span className="font-bold text-[#0d4f3c]">الحروف: </span>
                        <span className="text-[#283c35]">{rule.letters}</span>
                      </div>

                      <div className="rounded-xl bg-[#faf4e4] px-3 py-2.5 text-center">
                        <p
                          dir="rtl"
                          className="font-uthmani text-xl font-bold"
                          style={{ color: rule.badgeColor }}
                        >
                          {rule.exampleWord}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-[#7c652f]">
                          {rule.exampleSource}
                        </p>
                      </div>

                      <p className="text-[11px] leading-relaxed text-[#566b63]">
                        <strong className="text-[#146c53]">نصيحة عملية:</strong>{' '}
                        {rule.tip}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* Video & Audio Library (Dr. Ayman Suwaid & Sheikh Al-Husary) */
        <div className="space-y-3">
          {TAJWEED_MEDIA_LESSONS.map((lesson) => {
            const isCurrent = activeTrack?.id === lesson.id;
            const playingThis = isCurrent && isPlaying;
            const done = listenedLessonIds.includes(lesson.id);

            return (
              <article
                key={lesson.id}
                className="rounded-3xl bg-white p-4 shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                        lesson.kind === 'video'
                          ? 'bg-[#faf4e4] text-[#8c6a1c]'
                          : 'bg-[#e9f3ef] text-[#146c53]'
                      }`}
                    >
                      {lesson.kind === 'video' ? (
                        <Video className="h-4.5 w-4.5" aria-hidden="true" />
                      ) : (
                        <Headphones className="h-4.5 w-4.5" aria-hidden="true" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold text-[#8c6a1c]">
                        {lesson.scholar} ·{' '}
                        {lesson.kind === 'video' ? 'درس مرئي' : 'درس صوتي'}
                      </p>
                      <h3 className="mt-0.5 text-sm font-bold text-[#0d4f3c]">
                        {lesson.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#566b63]">
                        {lesson.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#eef3f0] pt-3">
                  <button
                    type="button"
                    onClick={() => onPlayLesson(lesson)}
                    className={`flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                      playingThis
                        ? 'bg-[#c49a3a] text-white'
                        : 'bg-[#146c53] text-white hover:bg-[#0f5a44]'
                    }`}
                  >
                    {playingThis ? (
                      <>
                        <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>إيقاف مؤقت</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>تشغيل ({lesson.durationLabel})</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleListened(lesson.id)}
                    className={`flex min-h-[36px] items-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors ${
                      done
                        ? 'bg-[#e6f5ee] text-[#0c5d41]'
                        : 'bg-[#f2f6f4] text-[#566b63] hover:bg-[#e3ece8]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{done ? 'تم الاستماع' : 'تمت؟'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
