import { useState } from 'react';
import { Check, Plus, RefreshCw } from 'lucide-react';
import { ForgottenSunnahItem } from '../data/sunnahAndReligion';

interface ForgottenSunnahCardProps {
  sunnah: ForgottenSunnahItem;
  alreadyAdded: boolean;
  onNextSunnah: () => void;
  onAddToHabits: (sunnah: ForgottenSunnahItem) => void;
}

export function ForgottenSunnahCard({
  sunnah,
  alreadyAdded,
  onNextSunnah,
  onAddToHabits,
}: ForgottenSunnahCardProps) {
  const [spinning, setSpinning] = useState(false);

  const handleNext = () => {
    setSpinning(true);
    onNextSunnah();
    window.setTimeout(() => setSpinning(false), 300);
  };

  return (
    <section
      aria-label="سُنة اليوم المهجورة"
      className="rounded-3xl bg-white p-5 shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)] ring-1 ring-[#e4ede8]"
    >
      {/* Top kicker line */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs">
          <span className="font-bold text-[#146c53]">سُنة اليوم المهجورة</span>
          <span className="mx-1.5 text-[#a7bab2]" aria-hidden="true">·</span>
          <span className="text-[#566b63]">{sunnah.source}</span>
        </div>

        <button
          type="button"
          onClick={handleNext}
          aria-label="عرض سُنة أخرى"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-[#566b63] transition-colors hover:bg-[#f0f6f3] hover:text-[#0d4f3c]"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 transition-transform duration-300 ${
              spinning ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Title & Hadith */}
      <h3 className="mt-2.5 text-base font-bold text-[#172621]">
        {sunnah.title}
      </h3>
      <p className="mt-2 rounded-2xl bg-[#f5faf7] px-3.5 py-2.5 font-quran text-[18px] leading-[1.85] text-[#0d4f3c]">
        {sunnah.hadith}
      </p>
      <p className="mt-2.5 text-xs leading-relaxed text-[#4b6159]">
        {sunnah.explanation}
      </p>

      {/* Action button: + Add to my habits */}
      <div className="mt-3.5 flex items-center justify-end border-t border-[#eef3f0] pt-3">
        <button
          type="button"
          onClick={() => onAddToHabits(sunnah)}
          disabled={alreadyAdded}
          className={`flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-all active:scale-[0.98] ${
            alreadyAdded
              ? 'bg-[#eef6f2] text-[#146c53]'
              : 'bg-[#faf4e4] text-[#8c6a1c] ring-1 ring-[#e6d6aa] hover:bg-[#f3e7c7]'
          }`}
        >
          {alreadyAdded ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>مُضافة بالفعل إلى عاداتك اليومية</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>أضفها لعاداتي</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
