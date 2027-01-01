import { useEffect, useState } from 'react';
import { Bell, BellOff, Moon, Sparkles, Sun } from 'lucide-react';

interface NawafilItem {
  id: string;
  title: string;
  schedule: string;
  virtue: string;
  hadith: string;
  isToday?: (now: Date) => boolean;
}

function getHijriDayNumber(now: Date): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-u-ca-islamic', {
      day: 'numeric',
    }).format(now);
    return Number(formatted) || 1;
  } catch {
    return 1;
  }
}

const NAWAFIL_LIST: NawafilItem[] = [
  {
    id: 'mon_thu',
    title: 'صيام الإثنين والخميس',
    schedule: 'أسبوعياً · الإثنين والخميس',
    virtue: 'تُعرض فيهما الأعمال على الله تعالى، وكان النبي ﷺ يتحرّى صيامهما شكراً وتقرباً.',
    hadith: '«تُعرض الأعمال يوم الإثنين والخميس، فأحب أن يُعرض عملي وأنا صائم».',
    isToday: (d) => d.getDay() === 1 || d.getDay() === 4,
  },
  {
    id: 'white_days',
    title: 'صيام الأيام البيض',
    schedule: 'شهرياً · 13 و 14 و 15 هجري',
    virtue: 'صيام ثلاثة أيام من كل شهر هجري يعادل صيام الدهر كله في الأجر والمثوبة.',
    hadith: '«صيام ثلاثة أيام من كل شهر صوم الدهر».',
    isToday: (d) => {
      const h = getHijriDayNumber(d);
      return h >= 13 && h <= 15;
    },
  },
  {
    id: 'rawatib',
    title: 'السنن الرواتب (12 ركعة)',
    schedule: 'يومياً · مع الفرائض',
    virtue: 'ركعتان قبل الفجر، ٤ قبل الظهر و٢ بعدها، ٢ بعد المغرب، ٢ بعد العشاء.',
    hadith: '«من صلى اثنتي عشرة ركعة في يوم وليلة بُني له بهن بيت في الجنة».',
    isToday: () => true,
  },
  {
    id: 'duha',
    title: 'صلاة الضحى',
    schedule: 'يومياً · بعد الشروق بربع ساعة حتى قبل الظهر',
    virtue: 'تُجزئ صدقةً عن كل مفصل من مفاصل الجسد الـ 360، وأقلها ركعتان.',
    hadith: '«ويُجزئ من ذلك ركعتان يركعهما من الضحى».',
    isToday: () => true,
  },
  {
    id: 'witr',
    title: 'صلاة الوتر',
    schedule: 'ليلاً · ختام صلاة الليل',
    virtue: 'سنة مؤكدة عظيمة القدر، لم يدعها النبي ﷺ لا في حضر ولا في سفر.',
    hadith: '«إن الله وتر يحب الوتر، فأوتروا يا أهل القرآن».',
    isToday: () => true,
  },
];

const STORAGE_KEY = 'uns_nawafil_reminders_v1';

export function NawafilRemindersCard({
  onNotify,
}: {
  onNotify?: (msg: string) => void;
}) {
  const [enabledIds, setEnabledIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return ['mon_thu', 'white_days', 'duha', 'witr'];
      return JSON.parse(raw) as string[];
    } catch {
      return ['mon_thu', 'white_days', 'duha', 'witr'];
    }
  });
  const [expandedId, setExpandedId] = useState<string | null>('mon_thu');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(enabledIds));
    } catch {
      // Ignore quota errors
    }
  }, [enabledIds]);

  const now = new Date();
  const isFastingDayToday =
    now.getDay() === 1 ||
    now.getDay() === 4 ||
    (getHijriDayNumber(now) >= 13 && getHijriDayNumber(now) <= 15);

  const toggleReminder = (item: NawafilItem) => {
    setEnabledIds((prev) => {
      const exists = prev.includes(item.id);
      const next = exists ? prev.filter((id) => id !== item.id) : [...prev, item.id];
      onNotify?.(
        exists
          ? `تم إيقاف تذكير «${item.title}»`
          : `تم تفعيل تذكير «${item.title}» (بدون إنترنت)`
      );
      return next;
    });
  };

  return (
    <section
      aria-label="تذكيرات الصيام والنوافل"
      className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0d4f3c]">
            <Moon className="h-4 w-4 text-[#c49a3a]" aria-hidden="true" />
            <span>تذكيرات الصيام والنوافل</span>
          </h3>
          <p className="mt-0.5 text-[11px] text-[#5e736b]">
            فضائل العبادات وتنبيهات محلية تعمل بدون إنترنت
          </p>
        </div>
        {isFastingDayToday && (
          <span className="shrink-0 rounded-xl bg-[#faf4e4] px-2.5 py-1 text-[10px] font-bold text-[#7c5c12]">
            اليوم يوم صيام مستحب
          </span>
        )}
      </div>

      <div className="mt-3 space-y-2">
        {NAWAFIL_LIST.map((item) => {
          const enabled = enabledIds.includes(item.id);
          const activeToday = item.isToday?.(now) ?? false;
          const expanded = expandedId === item.id;

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-3 transition-colors ${
                activeToday && (item.id === 'mon_thu' || item.id === 'white_days')
                  ? 'border-[#e4cf93] bg-[#fdfaf1]'
                  : 'border-[#e6eeea] bg-[#fafcfb]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : item.id)}
                  className="min-w-0 flex-1 text-right"
                >
                  <div className="flex items-center gap-1.5">
                    {item.id === 'duha' ? (
                      <Sun className="h-3.5 w-3.5 shrink-0 text-[#c49a3a]" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#146c53]" />
                    )}
                    <p className="truncate text-xs font-bold text-[#0d4f3c]">
                      {item.title}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-[#60766e]">
                    {item.schedule}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => toggleReminder(item)}
                  aria-label={
                    enabled ? `إيقاف تذكير ${item.title}` : `تفعيل تذكير ${item.title}`
                  }
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    enabled
                      ? 'bg-[#0d4f3c] text-[#f3dc9a]'
                      : 'bg-[#e7efeb] text-[#6a7f77]'
                  }`}
                >
                  {enabled ? (
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {expanded && (
                <div className="mt-2.5 space-y-1.5 border-t border-[#e8efec] pt-2.5 text-[11.5px] leading-relaxed">
                  <p className="text-[#2c443c]">{item.virtue}</p>
                  <p className="rounded-xl bg-[#eef6f2] px-2.5 py-1.5 font-medium text-[#0d4f3c]">
                    {item.hadith}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
