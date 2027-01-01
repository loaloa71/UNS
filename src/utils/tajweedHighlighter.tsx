import React from 'react';

export interface TajweedRuleLegend {
  id: 'idgham' | 'ikhfa' | 'qalqalah' | 'madd';
  label: string;
  color: string;
  darkColor: string;
  letters: string;
  hint: string;
}

export const TAJWEED_LEGEND: TajweedRuleLegend[] = [
  {
    id: 'idgham',
    label: 'الإدغام / الغنة',
    color: '#15803d',
    darkColor: '#6ee7a0',
    letters: 'ي ر م ل و ن · نّ مّ',
    hint: 'إدغام بغنة أو بلا غنة أو غنة مشددة',
  },
  {
    id: 'ikhfa',
    label: 'الإخفاء',
    color: '#d97706',
    darkColor: '#fbbf24',
    letters: 'ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك',
    hint: 'نطق متوسط بين الإظهار والإدغام مع غنة',
  },
  {
    id: 'qalqalah',
    label: 'القلقلة',
    color: '#2563eb',
    darkColor: '#7cb5ff',
    letters: 'ق ط ب ج د',
    hint: 'اهتزاز الحرف عند سكونه (قطب جد)',
  },
  {
    id: 'madd',
    label: 'المد',
    color: '#be185d',
    darkColor: '#f472b6',
    letters: 'آ · ٰ · متصل · منفصل · لازم',
    hint: 'إطالة الصوت بحرف المد حركتين أو أكثر',
  },
];

const IDGHAM_GHUNNAH = new Set(['ي', 'ن', 'م', 'و']);
const IDGHAM_NO_GHUNNAH = new Set(['ل', 'ر']);
const IZHAR_LETTERS = new Set(['ء', 'أ', 'إ', 'آ', 'ه', 'ع', 'ح', 'غ', 'خ']);
const IKHFA_NEXT = new Set([
  'ت',
  'ث',
  'ج',
  'د',
  'ذ',
  'ز',
  'س',
  'ش',
  'ص',
  'ض',
  'ط',
  'ظ',
  'ف',
  'ق',
  'ك',
]);
const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const MADD_LETTERS = new Set(['ا', 'و', 'ي', 'ى']);
const HAMZAH_FORMS = new Set(['ء', 'أ', 'إ', 'آ', 'ئ', 'ؤ']);

const HARAKAT_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;
const WAQF_ONLY_REGEX = /^[\u06D6-\u06ED]+$/;

function isDiacritic(ch: string): boolean {
  return HARAKAT_REGEX.test(ch);
}

interface LetterCluster {
  base: string;
  text: string;
  hasSukun: boolean;
  hasShaddah: boolean;
  hasTanween: boolean;
  hasDaggerAlif: boolean;
  hasMaddMark: boolean;
  hasVowel: boolean;
}

function splitWordToClusters(word: string): LetterCluster[] {
  const clusters: LetterCluster[] = [];
  let i = 0;
  while (i < word.length) {
    const base = word[i];
    let end = i + 1;
    while (end < word.length && isDiacritic(word[end])) {
      end++;
    }
    const text = word.slice(i, end);
    const marks = text.slice(1);
    clusters.push({
      base,
      text,
      hasSukun: marks.includes('\u0652'),
      hasShaddah: marks.includes('\u0651'),
      hasTanween:
        marks.includes('\u064B') ||
        marks.includes('\u064C') ||
        marks.includes('\u064D'),
      hasDaggerAlif: marks.includes('\u0670'),
      hasMaddMark: marks.includes('\u0653') || base === 'آ',
      hasVowel:
        marks.includes('\u064E') ||
        marks.includes('\u064F') ||
        marks.includes('\u0650'),
    });
    i = end;
  }
  return clusters;
}

function firstBaseLetter(word?: string): string | null {
  if (!word) return null;
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (isDiacritic(ch) || ch === 'ٱ') continue;
    return ch;
  }
  return null;
}

interface RuleAnnotation {
  label: string;
  color: string;
  ruleClass: string;
  priority: number;
}

const RULE_STYLES = {
  idghamGhunnah: {
    label: 'إدغام بغنة',
    color: '#15803d',
    ruleClass: 'tajweed-idgham',
    priority: 95,
  },
  idghamNoGhunnah: {
    label: 'إدغام بلا غنة',
    color: '#0f766e',
    ruleClass: 'tajweed-idgham-no-ghunnah',
    priority: 92,
  },
  iqlab: {
    label: 'إقلاب',
    color: '#7c3aed',
    ruleClass: 'tajweed-iqlab',
    priority: 94,
  },
  ikhfa: {
    label: 'إخفاء',
    color: '#d97706',
    ruleClass: 'tajweed-ikhfa',
    priority: 90,
  },
  izhar: {
    label: 'إظهار',
    color: '#0e7490',
    ruleClass: 'tajweed-izhar',
    priority: 72,
  },
  ghunnah: {
    label: 'غنة',
    color: '#15803d',
    ruleClass: 'tajweed-ghunnah',
    priority: 82,
  },
  qalqalah: {
    label: 'قلقلة',
    color: '#2563eb',
    ruleClass: 'tajweed-qalqalah',
    priority: 88,
  },
  maddLazim: {
    label: 'مد لازم',
    color: '#9d174d',
    ruleClass: 'tajweed-madd',
    priority: 98,
  },
  maddMuttasil: {
    label: 'مد متصل',
    color: '#be185d',
    ruleClass: 'tajweed-madd',
    priority: 96,
  },
  maddMunfasil: {
    label: 'مد منفصل',
    color: '#be185d',
    ruleClass: 'tajweed-madd',
    priority: 86,
  },
  maddTabii: {
    label: 'مد طبيعي',
    color: '#be185d',
    ruleClass: 'tajweed-madd',
    priority: 65,
  },
} as const satisfies Record<string, RuleAnnotation>;

function classifyNoonRule(nextBase: string | null): RuleAnnotation | null {
  if (!nextBase) return null;
  if (nextBase === 'ب') return RULE_STYLES.iqlab;
  if (IDGHAM_GHUNNAH.has(nextBase)) return RULE_STYLES.idghamGhunnah;
  if (IDGHAM_NO_GHUNNAH.has(nextBase)) return RULE_STYLES.idghamNoGhunnah;
  if (IKHFA_NEXT.has(nextBase)) return RULE_STYLES.ikhfa;
  if (IZHAR_LETTERS.has(nextBase)) return RULE_STYLES.izhar;
  return null;
}

/**
 * Renders Arabic Quranic text with:
 * 1) Pure inline letter-color spans inside each word (preserving native Arabic shaping).
 * 2) A crisp, small colored Tajweed rule name directly ABOVE each relevant word so the
 *    reader knows the exact rule immediately without looking down at a legend.
 */
export function renderTajweedText(text: string): React.ReactNode[] {
  const words = text.split(/\s+/).filter(Boolean);

  return words.map((word, wIdx) => {
    // Keep standalone waqf marks crisp without adding empty ruby columns
    if (WAQF_ONLY_REGEX.test(word)) {
      return (
        <span key={`w-${wIdx}`} className="mx-0.5 text-[#8c6a1c]">
          {word}
        </span>
      );
    }

    const clusters = splitWordToClusters(word);
    // Find next meaningful word (skip standalone waqf punctuation)
    let nextWord: string | undefined;
    for (let j = wIdx + 1; j < words.length; j++) {
      if (!WAQF_ONLY_REGEX.test(words[j])) {
        nextWord = words[j];
        break;
      }
    }
    const nextWordFirstBase = firstBaseLetter(nextWord);
    const isLastWordOfVerse = !nextWord;

    let topAnnotation: RuleAnnotation | null = null;
    const setTop = (rule: RuleAnnotation) => {
      if (!topAnnotation || rule.priority > topAnnotation.priority) {
        topAnnotation = rule;
      }
    };

    const letterNodes: React.ReactNode[] = clusters.map((c, cIdx) => {
      const nextInWord = clusters[cIdx + 1];
      const nextBase = nextInWord ? nextInWord.base : nextWordFirstBase;
      let applied: RuleAnnotation | null = null;

      // 1. Madd rules (مد لازم / متصل / منفصل / طبيعي)
      if (c.hasMaddMark) {
        applied = nextInWord?.hasShaddah
          ? RULE_STYLES.maddLazim
          : nextInWord && HAMZAH_FORMS.has(nextInWord.base)
            ? RULE_STYLES.maddMuttasil
            : RULE_STYLES.maddLazim;
      } else if (c.base === 'ا' && nextInWord?.hasShaddah && cIdx > 0 && clusters[cIdx - 1].hasVowel) {
        // E.g. الضَّالِّينَ
        applied = RULE_STYLES.maddLazim;
      } else if (MADD_LETTERS.has(c.base) && !c.hasSukun && !c.hasShaddah) {
        if (nextInWord && HAMZAH_FORMS.has(nextInWord.base)) {
          applied = RULE_STYLES.maddMuttasil;
        } else if (!nextInWord && nextWordFirstBase && HAMZAH_FORMS.has(nextWordFirstBase)) {
          applied = RULE_STYLES.maddMunfasil;
        }
      }

      if (!applied && c.hasDaggerAlif) {
        applied = RULE_STYLES.maddTabii;
      }

      // 2. Noon Sakinah & Tanween rules (إدغام بغنة / بلا غنة / إخفاء / إقلاب / إظهار)
      const isNoonSakinah =
        c.base === 'ن' && (c.hasSukun || (!c.hasVowel && !c.hasShaddah));
      if (!applied && (isNoonSakinah || c.hasTanween)) {
        applied = classifyNoonRule(nextBase);
      }

      // 3. Noon/Meem Mushaddadah (غنة)
      if (!applied && (c.base === 'ن' || c.base === 'م') && c.hasShaddah) {
        applied = RULE_STYLES.ghunnah;
      }

      // 4. Qalqalah (ق ط ب ج د with sukun or stopped at end of verse)
      if (!applied && QALQALAH_LETTERS.has(c.base)) {
        const isAtEndCluster = !nextInWord && isLastWordOfVerse;
        if (c.hasSukun || isAtEndCluster) {
          applied = RULE_STYLES.qalqalah;
        }
      }

      if (applied) {
        setTop(applied);
        return (
          <span
            key={cIdx}
            className={applied.ruleClass}
            style={{ color: applied.color, fontWeight: 700 }}
          >
            {c.text}
          </span>
        );
      }

      return <React.Fragment key={cIdx}>{c.text}</React.Fragment>;
    });

    const chosenRule = topAnnotation as RuleAnnotation | null;

    return (
      <span
        key={`w-${wIdx}`}
        className="mx-[3px] mb-1.5 inline-flex flex-col items-center justify-end align-bottom"
      >
        {chosenRule ? (
          <span
            className={`mb-0.5 select-none whitespace-nowrap rounded-md px-1 py-[1px] font-sans text-[9px] font-bold leading-none ${chosenRule.ruleClass}`}
            style={{
              color: chosenRule.color,
              backgroundColor: `${chosenRule.color}14`,
            }}
          >
            {chosenRule.label}
          </span>
        ) : (
          <span className="mb-0.5 h-[11px] select-none" aria-hidden="true" />
        )}
        <span className="leading-[1.45]">{letterNodes}</span>
      </span>
    );
  });
}
