import { Check, Pencil, Plus, Sparkles } from 'lucide-react';
import { WirdItem } from '../types';

interface AwradSectionProps {
  awrad: WirdItem[];
  onIncrementCompleted: (id: string) => void;
  onIncreaseTarget: (id: string) => void;
  onEdit: (wird: WirdItem) => void;
  onOpenAdd: () => void;
}

export function AwradSection({
  awrad,
  onIncrementCompleted,
  onIncreaseTarget,
  onEdit,
  onOpenAdd,
}: AwradSectionProps) {
  const completedCount = awrad.filter((w) => w.completed >= w.target).length;
  const totalCount = awrad.length;
  const overallPercent =
    totalCount === 0
      ? 0
      : Math.round(
          (awrad.reduce(
            (sum, w) => sum + Math.min(1, w.completed / Math.max(1, w.target)),
            0
          ) /
            totalCount) *
            100
        );

  return (
    <section aria-label="أوراد اليوم" className="space-y-3.5">
      {/* Section Heading */}
      <div className="flex items-end justify-between gap-2 px-0.5">
        <div>
          <h2 className="text-lg font-bold text-[#172621]">أوراد اليوم</h2>
          <p className="mt-0.5 text-xs text-[#566b63] tabular-nums">
            أُنجز {completedCount} من {totalCount} أوراد · {overallPercent}٪
          </p>
        </div>
        <span className="text-xs font-medium text-[#146c53] tabular-nums">
          انقر للعدّ أو (+) للهدف
        </span>
      </div>

      {/* Awrad List Card (single elevation with hairline dividers inside) */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]">
        {awrad.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[#c49a3a]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[#172621]">
              لا توجد أوراد بعد
            </p>
            <p className="mt-1 text-xs text-[#566b63]">
              أضف وردك الأول لمتابعة إنجازك اليومي بيسر وثبات.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#eef3f0]">
            {awrad.map((wird) => {
              const isDone = wird.completed >= wird.target;
              const pct = Math.min(
                100,
                Math.round((wird.completed / Math.max(1, wird.target)) * 100)
              );

              return (
                <li
                  key={wird.id}
                  className={`px-4 py-3.5 transition-colors ${
                    isDone ? 'bg-[#f4faf7]' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Tap-to-complete / increment progress button */}
                    <button
                      type="button"
                      onClick={() => onIncrementCompleted(wird.id)}
                      aria-label={`تسجيل إنجاز ${wird.title}`}
                      className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-all duration-150 active:scale-90 ${
                        isDone
                          ? 'bg-[#146c53] text-white shadow-[0_4px_12px_-4px_rgba(20,108,83,0.5)]'
                          : 'bg-[#e9f3ef] text-[#146c53] hover:bg-[#d7ebe3]'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                      ) : (
                        <span className="text-xs font-bold tabular-nums">
                          +{wird.completeStep}
                        </span>
                      )}
                    </button>

                    {/* Title, metadata & progress bar */}
                    <button
                      type="button"
                      onClick={() => onIncrementCompleted(wird.id)}
                      className="min-w-0 flex-1 text-right focus-visible:rounded-lg"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-sm font-semibold ${
                            isDone ? 'text-[#0d4f3c]' : 'text-[#172621]'
                          }`}
                        >
                          {wird.title}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-[#566b63] tabular-nums">
                        <span
                          className={`font-semibold ${
                            isDone ? 'text-[#146c53]' : 'text-[#172621]'
                          }`}
                        >
                          {wird.completed} / {wird.target}
                        </span>
                        <span>{wird.unit}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isDone ? 'font-medium text-[#c49a3a]' : ''}>
                          {isDone ? 'مكتمل بحمد الله' : `${pct}٪`}
                        </span>
                      </div>

                      {/* Slim progress track */}
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e8efec]">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isDone ? 'bg-[#c49a3a]' : 'bg-[#1b7a60]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  </div>

                  {/* Quick action row below for clean single-line target (+) & edit controls */}
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f0f4f2] pt-2.5 pr-14">
                    <span className="truncate text-[11px] text-[#788c84]">
                      {wird.subtitle || 'ورد يومي'}
                    </span>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onIncreaseTarget(wird.id)}
                        title={`زيادة الهدف بمقدار ${wird.targetStep}`}
                        aria-label={`زيادة العدد المستهدف لـ ${wird.title} بمقدار ${wird.targetStep}`}
                        className="flex min-h-[36px] items-center gap-1 rounded-xl bg-[#faf4e4] px-2.5 py-1.5 text-xs font-semibold text-[#8c6a1c] transition-colors hover:bg-[#f2e6c6] active:scale-95 whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="tabular-nums">+{wird.targetStep} هدف</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEdit(wird)}
                        aria-label={`تعديل ${wird.title}`}
                        className="flex min-h-[36px] items-center gap-1 rounded-xl bg-[#f3f7f5] px-2.5 py-1.5 text-xs font-medium text-[#3d544c] transition-colors hover:bg-[#e5eeea] active:scale-95 whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>تعديل</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Prominent Add New Wird / Habit Button */}
      <button
        type="button"
        onClick={onOpenAdd}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#146c53] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(20,108,83,0.45)] transition-all duration-150 hover:bg-[#0f5a44] active:scale-[0.98]"
      >
        <Plus className="h-4.5 w-4.5" aria-hidden="true" />
        <span>إضافة ورد أو عادة جديدة</span>
      </button>
    </section>
  );
}
