import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Flame,
  GraduationCap,
  Lock,
  Palette,
  Sparkles,
  Type,
  Users,
} from 'lucide-react';
import {
  FLIP_FONTS,
  FLIP_THEMES,
  FlipClockDisplay,
  FlipFontId,
  FlipThemeId,
} from './FlipClockDisplay';
import { StudyRoomInfo } from './StudyLockOverlay';
import { StudyAiAssistantView } from './StudyAiAssistantView';
import { StudySocialRoomsTab } from './StudySocialRoomsTab';
import { StudentProfile } from '../utils/studySocialService';

type HubTab = 'clock' | 'rooms' | 'ai';
type ClockMode = 'timer' | 'stopwatch' | 'pomodoro';

export interface StudyStats {
  totalMinutes: number;
  todayDate: string;
  todayMinutes: number;
  sessionsCount: number;
  streakDays: number;
}

const STORAGE_KEYS = {
  theme: 'uns_flip_theme_v1',
  font: 'uns_flip_font_v1',
  stats: 'uns_study_stats_v1',
  strictLock: 'uns_study_lock_strict_v1',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadStudyStats(): StudyStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.stats);
    if (!raw) {
      return {
        totalMinutes: 0,
        todayDate: todayIso(),
        todayMinutes: 0,
        sessionsCount: 0,
        streakDays: 0,
      };
    }
    const parsed = JSON.parse(raw) as StudyStats;
    if (parsed.todayDate !== todayIso()) {
      return { ...parsed, todayDate: todayIso(), todayMinutes: 0 };
    }
    return parsed;
  } catch {
    return {
      totalMinutes: 0,
      todayDate: todayIso(),
      todayMinutes: 0,
      sessionsCount: 0,
      streakDays: 0,
    };
  }
}

export function recordStudySession(studiedSeconds: number): StudyStats {
  const prev = loadStudyStats();
  const addedMinutes = Math.max(1, Math.round(studiedSeconds / 60));
  const next: StudyStats = {
    totalMinutes: prev.totalMinutes + addedMinutes,
    todayDate: todayIso(),
    todayMinutes: prev.todayMinutes + addedMinutes,
    sessionsCount: prev.sessionsCount + 1,
    streakDays: Math.max(1, prev.todayMinutes > 0 ? prev.streakDays : prev.streakDays + 1),
  };
  try {
    window.localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export interface LaunchStudySessionPayload {
  mode: ClockMode;
  durationSeconds: number;
  themeId: FlipThemeId;
  fontId: FlipFontId;
  sessionTitle: string;
  strictLock: boolean;
  room: StudyRoomInfo | null;
  profile?: StudentProfile | null;
  isCloudConnected?: boolean;
}

interface StudentsHubViewProps {
  stats: StudyStats;
  userName: string;
  chatMuted: boolean;
  onToggleChatMute: () => void;
  onStartLockedSession: (payload: LaunchStudySessionPayload) => void;
  onNotify: (msg: string) => void;
}

export function StudentsHubView({
  stats,
  userName,
  chatMuted,
  onToggleChatMute,
  onStartLockedSession,
  onNotify,
}: StudentsHubViewProps) {
  const [hubTab, setHubTab] = useState<HubTab>('clock');

  // Flip Clock configuration (saved offline)
  const [clockMode, setClockMode] = useState<ClockMode>('pomodoro');
  const [timerMinutes, setTimerMinutes] = useState<number>(45);
  const [pomodoroMinutes, setPomodoroMinutes] = useState<number>(25);
  const [sessionTitle, setSessionTitle] = useState<string>('');
  const [themeId, setThemeId] = useState<FlipThemeId>(() => {
    try {
      return (window.localStorage.getItem(STORAGE_KEYS.theme) as FlipThemeId) || 'emerald';
    } catch {
      return 'emerald';
    }
  });
  const [fontId, setFontId] = useState<FlipFontId>(() => {
    try {
      return (window.localStorage.getItem(STORAGE_KEYS.font) as FlipFontId) || 'modern';
    } catch {
      return 'modern';
    }
  });
  const [strictLock, setStrictLock] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.strictLock);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const handleSelectStrictLock = (next: boolean) => {
    setStrictLock(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.strictLock, String(next));
    } catch {
      // ignore
    }
  };

  const selectedTheme = useMemo(
    () => FLIP_THEMES.find((t) => t.id === themeId) ?? FLIP_THEMES[0],
    [themeId]
  );

  const handleSelectTheme = (id: FlipThemeId) => {
    setThemeId(id);
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, id);
    } catch {
      // ignore
    }
  };

  const handleSelectFont = (id: FlipFontId) => {
    setFontId(id);
    try {
      window.localStorage.setItem(STORAGE_KEYS.font, id);
    } catch {
      // ignore
    }
  };

  const displaySeconds =
    clockMode === 'stopwatch'
      ? 0
      : (clockMode === 'pomodoro' ? pomodoroMinutes : timerMinutes) * 60;

  const totalHoursLabel = (stats.totalMinutes / 60).toFixed(1);

  const handleLaunchSolo = () => {
    onStartLockedSession({
      mode: clockMode,
      durationSeconds: displaySeconds || 1,
      themeId,
      fontId,
      strictLock,
      sessionTitle:
        sessionTitle.trim() ||
        (clockMode === 'pomodoro'
          ? 'جلسة بومودورو مركّزة'
          : clockMode === 'stopwatch'
            ? 'مذاكرة مفتوحة'
            : 'جلسة تركيز عميق'),
      room: null,
    });
  };

  return (
    <div className="space-y-4 pb-2">
      {/* Top Hero Title */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0d4f3c] text-[#f3dc9a] shadow-sm">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#172621]">قسم الطلاب المتكامل</h2>
            <p className="text-[11px] text-[#566b63]">
              Flip Clock بدون نت · غرف مقفولة · مساعد AI
            </p>
          </div>
        </div>
      </div>

      {/* Main 3 Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#eef3f0] p-1">
        {(
          [
            { id: 'clock', label: 'Flip Clock', Icon: Clock },
            { id: 'rooms', label: 'جروب المذاكرة', Icon: Users },
            { id: 'ai', label: 'المساعد الذكي', Icon: Sparkles },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = hubTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setHubTab(id)}
              className={`flex items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-[11px] font-bold transition-all ${
                active
                  ? 'bg-white text-[#0d4f3c] shadow-sm'
                  : 'text-[#566b63] hover:text-[#172621]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* ──────────────── TAB 1: FLIP CLOCK (OFFLINE) ──────────────── */}
      {hubTab === 'clock' && (
        <div className="space-y-4">
          {/* Interactive Flip Clock Preview Stage */}
          <div
            className={`rounded-3xl p-5 shadow-[0_18px_36px_-18px_rgba(0,0,0,0.45)] ${selectedTheme.backdropClass}`}
          >
            {/* 3 Modes: Timer / Stopwatch / Pomodoro */}
            <div className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-black/20 p-1 backdrop-blur-sm">
              {(
                [
                  { id: 'pomodoro', label: 'بومودورو' },
                  { id: 'timer', label: 'المؤقت' },
                  { id: 'stopwatch', label: 'ساعة توقيت' },
                ] as const
              ).map((m) => {
                const active = clockMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setClockMode(m.id)}
                    className={`rounded-xl py-1.5 text-[11px] font-bold transition-colors ${
                      active
                        ? 'bg-[#e4c678] text-[#0c2d23]'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            <FlipClockDisplay
              totalSeconds={displaySeconds}
              themeId={themeId}
              fontId={fontId}
              showHours={displaySeconds >= 3600}
            />

            {/* Duration Presets */}
            {clockMode !== 'stopwatch' && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                {(clockMode === 'pomodoro' ? [15, 25, 45, 50] : [20, 45, 60, 90, 120]).map(
                  (mins) => {
                    const current =
                      clockMode === 'pomodoro' ? pomodoroMinutes : timerMinutes;
                    const active = current === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() =>
                          clockMode === 'pomodoro'
                            ? setPomodoroMinutes(mins)
                            : setTimerMinutes(mins)
                        }
                        className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                          active
                            ? 'bg-white text-[#0d4f3c]'
                            : 'bg-black/25 text-white/85 ring-1 ring-white/15 hover:bg-black/35'
                        }`}
                      >
                        {mins} د
                      </button>
                    );
                  }
                )}
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="اسم المادة أو الهدف (مثال: مراجعة الفيزياء)"
                className="w-full rounded-2xl border border-white/15 bg-black/20 px-3.5 py-2.5 text-center text-xs text-white placeholder:text-white/55 outline-none focus:border-[#e4c678]"
              />

              {/* Lock Flexibility Mode Selector: Normal vs Strict */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectStrictLock(false)}
                  className={`rounded-2xl px-2.5 py-2 text-center transition-all ${
                    !strictLock
                      ? 'bg-white text-[#0d4f3c] shadow-sm ring-2 ring-[#e4c678]'
                      : 'bg-black/25 text-white/80 ring-1 ring-white/15 hover:bg-black/35'
                  }`}
                >
                  <p className="text-[11px] font-bold">الوضع العادي</p>
                  <p
                    className={`mt-0.5 text-[9.5px] leading-tight ${
                      !strictLock ? 'text-[#566b63]' : 'text-white/60'
                    }`}
                  >
                    تتبع الوقت مع إمكانية الخروج
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectStrictLock(true)}
                  className={`rounded-2xl px-2.5 py-2 text-center transition-all ${
                    strictLock
                      ? 'bg-white text-[#0d4f3c] shadow-sm ring-2 ring-[#e4c678]'
                      : 'bg-black/25 text-white/80 ring-1 ring-white/15 hover:bg-black/35'
                  }`}
                >
                  <p className="text-[11px] font-bold">الوضع الصارم</p>
                  <p
                    className={`mt-0.5 text-[9.5px] leading-tight ${
                      strictLock ? 'text-[#566b63]' : 'text-white/60'
                    }`}
                  >
                    قفل الشاشة بملء الشاشة
                  </p>
                </button>
              </div>

              <button
                type="button"
                onClick={handleLaunchSolo}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e4c678] py-3 text-xs font-bold text-[#0b382b] shadow-lg transition-transform active:scale-[0.98]"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>
                  {strictLock
                    ? 'ابدأ المذاكرة وفعّل القفل الصارم'
                    : 'ابدأ المذاكرة بالوضع العادي'}
                </span>
              </button>
            </div>
          </div>

          {/* Study Statistics */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-[#e2ebe7]">
              <Clock className="mx-auto h-4 w-4 text-[#146c53]" aria-hidden="true" />
              <p className="mt-1 text-base font-extrabold tabular-nums text-[#0d4f3c]">
                {stats.todayMinutes} د
              </p>
              <p className="text-[10px] font-semibold text-[#566b63]">اليوم</p>
            </div>
            <div className="rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-[#e2ebe7]">
              <BarChart3 className="mx-auto h-4 w-4 text-[#146c53]" aria-hidden="true" />
              <p className="mt-1 text-base font-extrabold tabular-nums text-[#0d4f3c]">
                {totalHoursLabel} س
              </p>
              <p className="text-[10px] font-semibold text-[#566b63]">إجمالي الساعات</p>
            </div>
            <div className="rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-[#e2ebe7]">
              <Flame className="mx-auto h-4 w-4 text-[#c49a3a]" aria-hidden="true" />
              <p className="mt-1 text-base font-extrabold tabular-nums text-[#0d4f3c]">
                {stats.sessionsCount}
              </p>
              <p className="text-[10px] font-semibold text-[#566b63]">جلسات مكتملة</p>
            </div>
          </div>

          {/* Theme & Font Customization */}
          <div className="space-y-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#172621]">
                <Palette className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
                <span>الموضوع والخلفية</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {FLIP_THEMES.map((t) => {
                  const active = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectTheme(t.id)}
                      className={`flex flex-col items-center gap-1 rounded-2xl p-2 text-[9.5px] font-bold transition-all ${
                        active
                          ? 'bg-[#eef6f2] text-[#0d4f3c] ring-2 ring-[#146c53]'
                          : 'bg-[#f8fbf9] text-[#566b63] ring-1 ring-[#e2ebe7]'
                      }`}
                    >
                      <span
                        className="h-6 w-6 rounded-full shadow-inner ring-1 ring-black/15"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span className="truncate w-full text-center">{t.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#eef3f0] pt-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#172621]">
                <Type className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
                <span>شكل الخط</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {FLIP_FONTS.map((f) => {
                  const active = f.id === fontId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleSelectFont(f.id)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors ${
                        active
                          ? 'bg-[#eef6f2] font-bold text-[#0d4f3c] ring-1 ring-[#146c53]'
                          : 'bg-[#f8fbf9] font-medium text-[#566b63] ring-1 ring-[#e2ebe7]'
                      }`}
                    >
                      <span>{f.label}</span>
                      <span
                        className="text-sm font-bold"
                        style={{ fontFamily: f.fontFamily }}
                      >
                        25
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────── TAB 2: SOCIAL STUDY ROOMS, FRIENDS & CHAT ──────────────── */}
      {hubTab === 'rooms' && (
        <StudySocialRoomsTab
          defaultName={userName}
          chatMuted={chatMuted}
          onToggleChatMute={onToggleChatMute}
          onLaunchRoomSession={(room, durationMin, profile, isCloudConnected) => {
            onStartLockedSession({
              mode: 'timer',
              durationSeconds: durationMin * 60,
              themeId,
              fontId,
              strictLock,
              sessionTitle: room.name,
              room,
              profile,
              isCloudConnected,
            });
          }}
          onNotify={onNotify}
        />
      )}

      {/* ──────────────── TAB 3: AI NOTEBOOK ASSISTANT ──────────────── */}
      {hubTab === 'ai' && <StudyAiAssistantView onNotify={onNotify} />}
    </div>
  );
}
