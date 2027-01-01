import { FormEvent, useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { WirdItem } from '../types';

interface WirdModalProps {
  open: boolean;
  editingWird: WirdItem | null;
  onClose: () => void;
  onSave: (data: Omit<WirdItem, 'id'>, existingId?: string) => void;
  onDelete?: (id: string) => void;
}

const TARGET_PRESETS = [10, 33, 50, 100];
const UNIT_OPTIONS = ['مرة', 'صفحة', 'ركعة', 'دقيقة', 'فترة'];

export function WirdModal({
  open,
  editingWird,
  onClose,
  onSave,
  onDelete,
}: WirdModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [target, setTarget] = useState(33);
  const [completed, setCompleted] = useState(0);
  const [unit, setUnit] = useState('مرة');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingWird) {
      setTitle(editingWird.title);
      setSubtitle(editingWird.subtitle ?? '');
      setTarget(editingWird.target);
      setCompleted(editingWird.completed);
      setUnit(editingWird.unit);
    } else {
      setTitle('');
      setSubtitle('');
      setTarget(33);
      setCompleted(0);
      setUnit('مرة');
    }
    setError('');
  }, [open, editingWird]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('يرجى كتابة اسم الذكر أو العادة.');
      return;
    }
    const cleanTarget = Math.max(1, Math.floor(Number(target) || 1));
    const cleanCompleted = Math.max(0, Math.floor(Number(completed) || 0));
    const targetStep = cleanTarget >= 40 ? 10 : cleanTarget >= 10 ? 5 : 1;
    const completeStep =
      unit === 'صفحة' && cleanTarget >= 4 ? 2 : 1;

    onSave(
      {
        title: cleanTitle,
        subtitle: subtitle.trim() || 'ورد يومي',
        target: cleanTarget,
        completed: cleanCompleted,
        unit,
        targetStep: editingWird ? editingWird.targetStep : targetStep,
        completeStep: editingWird ? editingWird.completeStep : completeStep,
      },
      editingWird?.id
    );
    onClose();
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#0a2920]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wird-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-h-[88%] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-7 pt-3 shadow-[0_-12px_40px_-10px_rgba(13,79,60,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#d4dfd9]" />

        <div className="flex items-center justify-between gap-3">
          <h3
            id="wird-modal-title"
            className="text-base font-bold text-[#172621]"
          >
            {editingWird ? 'تعديل الورد اليومي' : 'إضافة ورد أو عادة جديدة'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#566b63] hover:bg-[#f2f6f4]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Title */}
          <div>
            <label
              htmlFor="wird-title"
              className="mb-1.5 block text-xs font-semibold text-[#2d413a]"
            >
              اسم الذكر أو العادة
            </label>
            <input
              id="wird-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثال: سبحان الله وبحمده، أو صلاة الضحى"
              className="h-11 w-full rounded-xl border border-[#d6e2dc] bg-[#f8fbf9] px-3.5 text-sm text-[#172621] placeholder:text-[#8ea19a] focus:border-[#146c53] focus:bg-white focus:outline-none"
              autoFocus
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-[#b53d2e]">{error}</p>
            )}
          </div>

          {/* Subtitle / reminder note */}
          <div>
            <label
              htmlFor="wird-subtitle"
              className="mb-1.5 block text-xs font-semibold text-[#2d413a]"
            >
              ملاحظة مختصرة (اختياري)
            </label>
            <input
              id="wird-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="مثال: بعد صلاة الفجر"
              className="h-11 w-full rounded-xl border border-[#d6e2dc] bg-[#f8fbf9] px-3.5 text-sm text-[#172621] placeholder:text-[#8ea19a] focus:border-[#146c53] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Target Count + quick presets */}
          <div>
            <label
              htmlFor="wird-target"
              className="mb-1.5 block text-xs font-semibold text-[#2d413a]"
            >
              العدد المطلوب يومياً
            </label>
            <div className="flex items-center gap-2">
              <input
                id="wird-target"
                type="number"
                min={1}
                max={10000}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="h-11 w-28 rounded-xl border border-[#d6e2dc] bg-[#f8fbf9] px-3 text-center text-sm font-bold text-[#172621] tabular-nums focus:border-[#146c53] focus:bg-white focus:outline-none"
              />
              <div className="flex flex-1 flex-wrap gap-1.5">
                {TARGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTarget(preset)}
                    className={`min-h-[38px] rounded-xl px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                      target === preset
                        ? 'bg-[#146c53] text-white'
                        : 'bg-[#edf3f0] text-[#354c44] hover:bg-[#dce8e2]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Completed count when editing */}
          {editingWird && (
            <div>
              <label
                htmlFor="wird-completed"
                className="mb-1.5 block text-xs font-semibold text-[#2d413a]"
              >
                المُنجز حتى الآن
              </label>
              <input
                id="wird-completed"
                type="number"
                min={0}
                max={100000}
                value={completed}
                onChange={(e) => setCompleted(Number(e.target.value))}
                className="h-11 w-28 rounded-xl border border-[#d6e2dc] bg-[#f8fbf9] px-3 text-center text-sm font-bold text-[#172621] tabular-nums focus:border-[#146c53] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {/* Unit */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#2d413a]">
              الوحدة
            </span>
            <div className="flex flex-wrap gap-1.5">
              {UNIT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setUnit(opt)}
                  className={`min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition-colors ${
                    unit === opt
                      ? 'bg-[#faf4e4] font-semibold text-[#8c6a1c] ring-1 ring-[#c49a3a]/40'
                      : 'bg-[#f3f7f5] text-[#455c54] hover:bg-[#e5eeea]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-[#146c53] text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(20,108,83,0.45)] transition-colors hover:bg-[#0f5a44] active:scale-[0.98]"
            >
              {editingWird ? 'حفظ التعديلات' : 'إضافة إلى قائمتي'}
            </button>

            {editingWird && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingWird.id);
                  onClose();
                }}
                aria-label="حذف هذا الورد"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fceceb] text-[#b53d2e] transition-colors hover:bg-[#f7d8d6] active:scale-95"
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
