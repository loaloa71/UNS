import { Check, Type } from 'lucide-react';

export type ArabicFontId = 'naskh' | 'uthmani' | 'ruqaa' | 'kufi' | 'cairo';
export type FontSizeId = 'small' | 'medium' | 'large' | 'xlarge';

export interface ArabicFontOption {
  id: ArabicFontId;
  label: string;
  subtitle: string;
  fontFamily: string;
}

export interface FontSizeOption {
  id: FontSizeId;
  label: string;
  scale: number;
  previewPx: number;
}

export const ARABIC_FONT_OPTIONS: ArabicFontOption[] = [
  {
    id: 'naskh',
    label: 'خط النسخ الأصيل',
    subtitle: 'واضح وكلاسيكي',
    fontFamily: '"Amiri", Georgia, serif',
  },
  {
    id: 'uthmani',
    label: 'الخط العثماني',
    subtitle: 'رسم المصحف الشريف',
    fontFamily: '"Amiri Quran", "Amiri", Georgia, serif',
  },
  {
    id: 'ruqaa',
    label: 'خط الرقعة',
    subtitle: 'خط عربي انسيابي',
    fontFamily: '"Aref Ruqaa", "Amiri", serif',
  },
  {
    id: 'kufi',
    label: 'الخط الكوفي',
    subtitle: 'طابع هندسي أصيل',
    fontFamily: '"Reem Kufi", "IBM Plex Sans Arabic", sans-serif',
  },
  {
    id: 'cairo',
    label: 'خط القاهرة الحديث',
    subtitle: 'عصري ومريح للشاشات',
    fontFamily: '"Cairo", "IBM Plex Sans Arabic", sans-serif',
  },
];

export const FONT_SIZE_OPTIONS: FontSizeOption[] = [
  { id: 'small', label: 'صغير', scale: 0.92, previewPx: 20 },
  { id: 'medium', label: 'متوسط', scale: 1, previewPx: 24 },
  { id: 'large', label: 'كبير', scale: 1.09, previewPx: 28 },
  { id: 'xlarge', label: 'كبير جداً', scale: 1.18, previewPx: 32 },
];

interface FontCustomizationSectionProps {
  fontId: ArabicFontId;
  sizeId: FontSizeId;
  onChangeFont: (id: ArabicFontId) => void;
  onChangeSize: (id: FontSizeId) => void;
}

export function FontCustomizationSection({
  fontId,
  sizeId,
  onChangeFont,
  onChangeSize,
}: FontCustomizationSectionProps) {
  const activeFont =
    ARABIC_FONT_OPTIONS.find((f) => f.id === fontId) ?? ARABIC_FONT_OPTIONS[0];
  const activeSize =
    FONT_SIZE_OPTIONS.find((s) => s.id === sizeId) ?? FONT_SIZE_OPTIONS[1];
  const sizeIndex = Math.max(
    0,
    FONT_SIZE_OPTIONS.findIndex((s) => s.id === sizeId)
  );

  return (
    <section className="rounded-2xl bg-white p-3.5 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-bold text-[#0d4f3c]">
        <Type className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
        <span>تخصيص الخط العربي وحجمه</span>
      </div>

      {/* Live Preview Box */}
      <div className="mt-2.5 rounded-2xl bg-[#f3f8f6] px-4 py-5 text-center ring-1 ring-[#e2ebe7]">
        <p
          dir="rtl"
          className="leading-[1.9] text-[#0d4f3c] transition-all duration-200"
          style={{
            fontFamily: activeFont.fontFamily,
            fontSize: `${activeSize.previewPx}px`,
          }}
        >
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </p>
        <p className="mt-1.5 text-[10.5px] text-[#6a7f77]">
          {activeFont.label} · {activeSize.label}
        </p>
      </div>

      {/* Font Family Selector List */}
      <div className="mt-3 space-y-1.5">
        {ARABIC_FONT_OPTIONS.map((font) => {
          const selected = font.id === fontId;
          return (
            <button
              key={font.id}
              type="button"
              onClick={() => onChangeFont(font.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right transition-colors ${
                selected
                  ? 'bg-[#e9f3ef] ring-1 ring-[#b8dfd0]'
                  : 'bg-[#f8fbf9] hover:bg-[#edf4f1]'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-sm font-bold leading-snug ${
                    selected ? 'text-[#0d4f3c]' : 'text-[#172621]'
                  }`}
                  style={{ fontFamily: font.fontFamily }}
                >
                  {font.label}
                </p>
                <p className="text-[10px] text-[#6a7f77]">{font.subtitle}</p>
              </div>
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  selected
                    ? 'border-[#146c53] bg-[#146c53] text-white'
                    : 'border-[#c8d5cf]'
                }`}
              >
                {selected && <Check className="h-3 w-3" aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Font Size Slider + Labeled Steps */}
      <div className="mt-3.5 border-t border-[#eef3f0] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#172621]">حجم الخط</span>
          <span className="font-bold text-[#146c53]">{activeSize.label}</span>
        </div>

        <input
          type="range"
          min={0}
          max={FONT_SIZE_OPTIONS.length - 1}
          step={1}
          value={sizeIndex}
          onChange={(e) => {
            const next = FONT_SIZE_OPTIONS[Number(e.target.value)];
            if (next) onChangeSize(next.id);
          }}
          aria-label="التحكم في حجم الخط"
          className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#dce7e2] accent-[#146c53]"
        />

        <div className="mt-2 grid grid-cols-4 gap-1">
          {FONT_SIZE_OPTIONS.map((opt) => {
            const active = opt.id === sizeId;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSize(opt.id)}
                className={`rounded-lg py-1.5 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#146c53] text-white'
                    : 'bg-[#f1f6f4] text-[#566b63] hover:bg-[#e1ece7]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
