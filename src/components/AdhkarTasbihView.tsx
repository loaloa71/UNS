import { useState } from 'react';
import { Check, Languages, RotateCcw } from 'lucide-react';
import { AdhkarEntry, AppLanguage, TasbihPhrase } from '../types';
import { ADHKAR_TRANSLATIONS, UI_STRINGS } from '../data/i18n';
import { TasbihWidget } from './TasbihWidget';

interface AdhkarTasbihViewProps {
  phrases: TasbihPhrase[];
  selectedPhraseId: string;
  onSelectPhrase: (id: string) => void;
  count: number;
  target: number;
  totalLifetime: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onIncrement: () => void;
  onReset: () => void;
  onSelectTarget: (target: number) => void;
  adhkar: AdhkarEntry[];
  adhkarProgress: Record<string, number>;
  onTapAdhkar: (entry: AdhkarEntry) => void;
  onResetAdhkarCategory: (category: AdhkarEntry['category']) => void;
  language: AppLanguage;
  showTranslationsByDefault: boolean;
}

const CATEGORIES: { id: AdhkarEntry['category']; label: string }[] = [
  { id: 'morning', label: 'الصباح' },
  { id: 'evening', label: 'المساء' },
  { id: 'after_prayer', label: 'بعد الصلاة' },
];

export function AdhkarTasbihView({
  phrases,
  selectedPhraseId,
  onSelectPhrase,
  count,
  target,
  totalLifetime,
  soundEnabled,
  onToggleSound,
  onIncrement,
  onReset,
  onSelectTarget,
  adhkar,
  adhkarProgress,
  onTapAdhkar,
  onResetAdhkarCategory,
  language,
  showTranslationsByDefault,
}: AdhkarTasbihViewProps) {
  const [mode, setMode] = useState<'tasbih' | 'adhkar'>('tasbih');
  const [category, setCategory] = useState<AdhkarEntry['category']>('morning');
  const [openTranslations, setOpenTranslations] = useState<string[]>([]);

  const t = UI_STRINGS[language];
  const items = adhkar.filter((item) => item.category === category);
  const doneCount = items.filter(
    (item) => (adhkarProgress[item.id] ?? 0) >= item.target
  ).length;

  const isTranslationVisible = (id: string) =>
    showTranslationsByDefault || openTranslations.includes(id);

  const toggleTranslation = (id: string) => {
    setOpenTranslations((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-4">
      {/* Mode Segmented Toggle */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#e9f0ed] p-1">
        <button
          type="button"
          onClick={() => setMode('tasbih')}
          className={`min-h-[42px] rounded-xl text-sm font-semibold transition-colors ${
            mode === 'tasbih'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          {t.tasbihTitle}
        </button>
        <button
          type="button"
          onClick={() => setMode('adhkar')}
          className={`min-h-[42px] rounded-xl text-sm font-semibold transition-colors ${
            mode === 'adhkar'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          {t.nav.adhkar}
        </button>
      </div>

      {mode === 'tasbih' ? (
        <div className="space-y-4">
          <TasbihWidget
            phrases={phrases}
            selectedPhraseId={selectedPhraseId}
            onSelectPhrase={onSelectPhrase}
            count={count}
            target={target}
            totalLifetime={totalLifetime}
            soundEnabled={soundEnabled}
            onToggleSound={onToggleSound}
            onIncrement={onIncrement}
            onReset={onReset}
            onSelectTarget={onSelectTarget}
          />

          <div className="rounded-2xl bg-[#faf4e4] px-4 py-3.5 text-center">
            <p className="font-quran text-base font-bold text-[#6e5214]">
              ﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾
            </p>
            <p className="mt-1 text-[11px] text-[#8c6a1c]">
              سورة الرعد · الآية ٢٨
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Category Filters */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#146c53] text-white'
                        : 'bg-white text-[#415950] shadow-sm hover:bg-[#eef4f1]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onResetAdhkarCategory(category)}
              aria-label="إعادة ضبط أذكار هذا القسم"
              className="flex min-h-[36px] items-center gap-1 rounded-xl bg-white px-2.5 text-xs font-medium text-[#566b63] shadow-sm hover:bg-[#eef4f1]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إعادة</span>
            </button>
          </div>

          <p className="px-0.5 text-xs text-[#566b63] tabular-nums">
            أُنجز {doneCount} من {items.length} · اضغط على الذكر للعدّ
          </p>

          <div className="space-y-3">
            {items.map((entry) => {
              const current = adhkarProgress[entry.id] ?? 0;
              const remaining = Math.max(0, entry.target - current);
              const done = remaining === 0;
              const trans = ADHKAR_TRANSLATIONS[entry.id];
              const showTrans = isTranslationVisible(entry.id) && trans;

              return (
                <div
                  key={entry.id}
                  className={`rounded-3xl p-4 transition-all duration-150 ${
                    done
                      ? 'bg-[#f1f8f5] shadow-[0_4px_14px_-8px_rgba(13,79,60,0.12)]'
                      : 'bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onTapAdhkar(entry)}
                    className="block w-full text-right active:opacity-80"
                  >
                    <p
                      dir="rtl"
                      className="font-quran text-[19px] leading-[1.95] text-[#172621]"
                    >
                      {entry.text}
                    </p>
                  </button>

                  {/* Optional English translation & Latin transliteration */}
                  {showTrans && (
                    <div
                      dir="ltr"
                      className="mt-3 space-y-1.5 rounded-2xl bg-[#f7faf8] px-3.5 py-2.5 text-left ring-1 ring-[#e4ede8]"
                    >
                      <p className="text-[11px] font-medium italic leading-relaxed text-[#146c53]">
                        {trans.transliteration}
                      </p>
                      <p className="text-xs leading-relaxed text-[#394f47]">
                        {trans.translation}
                      </p>
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#eef3f0] pt-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      {trans && !showTranslationsByDefault && (
                        <button
                          type="button"
                          onClick={() => toggleTranslation(entry.id)}
                          aria-label={t.translateBtn}
                          className={`flex min-h-[30px] shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                            openTranslations.includes(entry.id)
                              ? 'bg-[#e9f3ef] text-[#0d4f3c]'
                              : 'bg-[#f4f7f5] text-[#566b63] hover:bg-[#e7efeb]'
                          }`}
                        >
                          <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{openTranslations.includes(entry.id) ? 'إخفاء' : 'EN'}</span>
                        </button>
                      )}
                      <span className="truncate text-[11px] text-[#566b63]">
                        {entry.reward}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTapAdhkar(entry)}
                      className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold tabular-nums transition-transform active:scale-95 ${
                        done
                          ? 'bg-[#146c53] text-white'
                          : 'bg-[#faf4e4] text-[#8c6a1c]'
                      }`}
                    >
                      {done ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>تم</span>
                        </>
                      ) : (
                        <span>المتبقي {remaining}</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
