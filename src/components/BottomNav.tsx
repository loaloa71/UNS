import { BookOpen, GraduationCap, Headphones, Home, Library, Sparkles } from 'lucide-react';
import { AppLanguage, TabId } from '../types';
import { UI_STRINGS } from '../data/i18n';

interface BottomNavProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  language: AppLanguage;
}

const NAV_ITEMS: { id: TabId; Icon: typeof Home }[] = [
  { id: 'home', Icon: Home },
  { id: 'adhkar', Icon: Sparkles },
  { id: 'quran', Icon: BookOpen },
  { id: 'audio', Icon: Headphones },
  { id: 'library', Icon: Library },
  { id: 'students', Icon: GraduationCap },
];

export function BottomNav({ activeTab, onChangeTab, language }: BottomNavProps) {
  const t = UI_STRINGS[language];

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="safe-area-bottom z-40 shrink-0 border-t border-[#e2ebe7] bg-white/95 px-1 pt-1.5 backdrop-blur-md"
    >
      <div className="grid grid-cols-6 items-center gap-0.5">
        {NAV_ITEMS.map(({ id, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[54px] flex-col items-center justify-center rounded-2xl px-0.5 py-1.5 transition-colors duration-150 ${
                active
                  ? 'bg-[#eef6f2] text-[#0d4f3c]'
                  : 'text-[#6a7f77] hover:bg-[#f6faf8] hover:text-[#172621]'
              }`}
            >
              <Icon
                className={`h-[19px] w-[19px] transition-transform duration-150 ${
                  active ? 'scale-105 text-[#146c53]' : 'text-[#6a7f77]'
                }`}
                strokeWidth={active ? 2.3 : 1.8}
                aria-hidden="true"
              />
              <span
                className={`mt-1 text-[9.5px] leading-tight whitespace-nowrap ${
                  active ? 'font-bold text-[#0d4f3c]' : 'font-medium'
                }`}
              >
                {t.nav[id]}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 h-1 w-5 rounded-full bg-[#c49a3a]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
