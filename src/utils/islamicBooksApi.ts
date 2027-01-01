export type BookCategoryId =
  | 'all'
  | 'tafsir'
  | 'hadith'
  | 'fiqh'
  | 'seerah'
  | 'tazkiyah'
  | 'dawah';

export interface BookCategoryMeta {
  id: BookCategoryId;
  label: string;
  query: string;
}

export const BOOK_CATEGORIES: BookCategoryMeta[] = [
  { id: 'all', label: 'الكل', query: '' },
  { id: 'tafsir', label: 'التفسير', query: 'تفسير القرآن' },
  { id: 'hadith', label: 'الحديث', query: 'صحيح البخاري حديث شريف' },
  { id: 'fiqh', label: 'الفقه', query: 'فقه السنة إسلامي' },
  { id: 'seerah', label: 'السيرة', query: 'السيرة النبوية' },
  { id: 'tazkiyah', label: 'الرقائق والتزكية', query: 'رقائق تزكية ابن القيم' },
  { id: 'dawah', label: 'كتب دعوية', query: 'كتب دينية دعوية معاصرة' },
];

export interface IslamicBookItem {
  id: string;
  title: string;
  author: string;
  category: Exclude<BookCategoryId, 'all'>;
  categoryLabel: string;
  year?: string;
  description?: string;
  source: 'archive' | 'openlibrary' | 'curated';
  archiveIdentifier?: string;
  openLibraryKey?: string;
  readerUrl?: string;
  pdfUrl?: string;
  coverUrl?: string;
}

export const CURATED_ISLAMIC_BOOKS: IslamicBookItem[] = [
  // التفسير
  {
    id: 'curated-tafsir-ibn-kathir',
    title: 'تفسير القرآن العظيم (ابن كثير)',
    author: 'الإمام إسماعيل بن كثير',
    category: 'tafsir',
    categoryLabel: 'التفسير',
    description: 'من أشهر كتب التفسير بالمأثور يربط الآية بالآية والسنة وأقوال السلف.',
    source: 'curated',
    archiveIdentifier: 'tafsir_ibn_katheer',
  },
  {
    id: 'curated-tafsir-muyassar',
    title: 'التفسير الميسر',
    author: 'مجمع الملك فهد لطباعة المصحف الشريف',
    category: 'tafsir',
    categoryLabel: 'التفسير',
    description: 'شرح واضح ومختصر لمعاني آيات القرآن الكريم بلغة عصرية سهلة.',
    source: 'curated',
    archiveIdentifier: 'altafsir-al-muyassar',
  },
  // الحديث
  {
    id: 'curated-riyad-salihin',
    title: 'رياض الصالحين',
    author: 'الإمام يحيى بن شرف النووي',
    category: 'hadith',
    categoryLabel: 'الحديث',
    description: 'أحاديث منتقاة في الآداب والأخلاق والزهد والعبادات اليومية للمسلم.',
    source: 'curated',
    archiveIdentifier: 'RiyadAsSaliheenArabic',
  },
  {
    id: 'curated-arbain-nawawi',
    title: 'الأربعون النووية',
    author: 'الإمام النووي',
    category: 'hadith',
    categoryLabel: 'الحديث',
    description: 'جوامع الكلم النبوي في أصول الدين وقواعد الإيمان والأخلاق.',
    source: 'curated',
    archiveIdentifier: '40nawawi',
  },
  {
    id: 'curated-sahih-bukhari',
    title: 'صحيح البخاري',
    author: 'الإمام محمد بن إسماعيل البخاري',
    category: 'hadith',
    categoryLabel: 'الحديث',
    description: 'الجامع الصحيح المسند من حديث رسول الله ﷺ وسننه وأيامه.',
    source: 'curated',
    archiveIdentifier: 'SahihAlBukhariArabic',
  },
  // الفقه
  {
    id: 'curated-fiqh-sunnah',
    title: 'فقه السنة',
    author: 'الشيخ سيد سابق',
    category: 'fiqh',
    categoryLabel: 'الفقه',
    description: 'عرض مبسّط لأحكام العبادات والمعاملات مقرونة بأدلتها من الكتاب والسنة.',
    source: 'curated',
    archiveIdentifier: 'fiqhus-sunnah',
  },
  // السيرة
  {
    id: 'curated-raheeq-makhtum',
    title: 'الرحيق المختوم',
    author: 'الشيخ صفي الرحمن المباركفوري',
    category: 'seerah',
    categoryLabel: 'السيرة',
    description: 'سيرة النبي ﷺ بأسلوب شيّق وموثّق حاز الجائزة الأولى عالمياً.',
    source: 'curated',
    archiveIdentifier: 'al-raheeq-al-makhtoom',
  },
  {
    id: 'curated-sirah-ibn-hisham',
    title: 'السيرة النبوية لابن هشام',
    author: 'عبد الملك بن هشام',
    category: 'seerah',
    categoryLabel: 'السيرة',
    description: 'أصل كتب السيرة النبوية الموثوقة عبر القرون.',
    source: 'curated',
    archiveIdentifier: 'sirat_ibn_hisham',
  },
  // الرقائق والتزكية
  {
    id: 'curated-daa-wa-dawaa',
    title: 'الداء والدواء (الجواب الكافي)',
    author: 'الإمام ابن قيم الجوزية',
    category: 'tazkiyah',
    categoryLabel: 'الرقائق والتزكية',
    description: 'علاج أمراض القلوب وطريق التوبة والسكينة ومحبة الله.',
    source: 'curated',
    archiveIdentifier: 'al-da-wa-al-dawa',
  },
  {
    id: 'curated-madarij-salikin',
    title: 'مدارج السالكين',
    author: 'الإمام ابن قيم الجوزية',
    category: 'tazkiyah',
    categoryLabel: 'الرقائق والتزكية',
    description: 'شرح منازل إياك نعبد وإياك نستعين وتزكية النفس.',
    source: 'curated',
    archiveIdentifier: 'madarij_salikin',
  },
  // كتب دعوية معاصرة
  {
    id: 'curated-li-annaka-allah',
    title: 'لأنك الله — رحلة إلى السماء السابعة',
    author: 'علي بن جابر الفيفي',
    category: 'dawah',
    categoryLabel: 'كتب دعوية',
    description: 'تأملات وجدانية لطيفة في معاني أسماء الله الحسنى وأثرها في الحياة.',
    source: 'curated',
    archiveIdentifier: 'LiAnnakaAllah',
  },
  {
    id: 'curated-fatatni-salah',
    title: 'فاتتني صلاة',
    author: 'إسلام جمال',
    category: 'dawah',
    categoryLabel: 'كتب دعوية',
    description: 'خطوات عملية وعادات نفسية للمحافظة على الصلوات الخمس في وقتها.',
    source: 'curated',
    archiveIdentifier: 'fatatni_salah',
  },
];

function guessCategoryFromText(text: string): {
  id: Exclude<BookCategoryId, 'all'>;
  label: string;
} {
  const t = text.toLowerCase();
  if (/تفسير|قرآن|مصحف|قران|tafsir|quran/.test(t)) {
    return { id: 'tafsir', label: 'التفسير' };
  }
  if (/حديث|صحيح|البخاري|مسلم|الترمذي|سنن|hadith/.test(t)) {
    return { id: 'hadith', label: 'الحديث' };
  }
  if (/فقه|أحكام|احكام|فتاوى|مذهب|fiqh/.test(t)) {
    return { id: 'fiqh', label: 'الفقه' };
  }
  if (/سيرة|النبوي|مغازي|الشمائل|seerah|sirah/.test(t)) {
    return { id: 'seerah', label: 'السيرة' };
  }
  if (/رقائق|تزكية|زهد|قلوب|مدارج|الداء والدواء|ابن القيم|الغزالي/.test(t)) {
    return { id: 'tazkiyah', label: 'الرقائق والتزكية' };
  }
  return { id: 'dawah', label: 'كتب دعوية' };
}

function normalizeBookTitle(title: string): string {
  return title
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Resolves a real downloadable PDF URL & embed reader URL from Internet Archive metadata.
 */
export async function resolveArchiveBookLinks(
  identifierOrQuery: string,
  fallbackTitle?: string
): Promise<{ identifier?: string; readerUrl?: string; pdfUrl?: string }> {
  let identifier = identifierOrQuery;

  const inspectMetadata = async (id: string) => {
    const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      files?: Array<{ name?: string; format?: string; size?: string }>;
      metadata?: { identifier?: string };
    };
    if (!Array.isArray(data.files) || data.files.length === 0) return null;
    const pdfFile =
      data.files.find(
        (f) =>
          typeof f.name === 'string' &&
          f.name.toLowerCase().endsWith('.pdf') &&
          !f.name.toLowerCase().includes('_text.pdf')
      ) ??
      data.files.find(
        (f) => typeof f.name === 'string' && f.name.toLowerCase().endsWith('.pdf')
      );
    return {
      identifier: data.metadata?.identifier || id,
      readerUrl: `https://archive.org/embed/${encodeURIComponent(id)}`,
      pdfUrl: pdfFile?.name
        ? `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(
            pdfFile.name
          ).replace(/%2F/g, '/')}`
        : undefined,
    };
  };

  try {
    const direct = await inspectMetadata(identifier);
    if (direct?.pdfUrl || direct?.readerUrl) return direct;
  } catch {
    // Fall through to search lookup
  }

  // Fallback: locate matching Arabic PDF on Internet Archive by title
  if (fallbackTitle) {
    try {
      const results = await searchInternetArchiveBooks(fallbackTitle, 5);
      const first = results.find((r) => r.archiveIdentifier);
      if (first?.archiveIdentifier) {
        identifier = first.archiveIdentifier;
        const resolved = await inspectMetadata(identifier);
        if (resolved) return resolved;
        return {
          identifier,
          readerUrl: `https://archive.org/embed/${encodeURIComponent(identifier)}`,
        };
      }
    } catch {
      // ignore
    }
  }

  return {
    identifier,
    readerUrl: `https://archive.org/embed/${encodeURIComponent(identifier)}`,
  };
}

async function searchInternetArchiveBooks(
  query: string,
  rows = 16
): Promise<IslamicBookItem[]> {
  const clean = query.trim();
  if (!clean) return [];

  const qExpr = `(${clean}) AND mediatype:texts AND (language:ara OR language:Arabic OR language:ar)`;
  const url =
    `https://archive.org/advancedsearch.php?q=${encodeURIComponent(qExpr)}` +
    `&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=description&fl[]=downloads` +
    `&sort[]=downloads+desc&rows=${rows}&page=1&output=json`;

  const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!res.ok) throw new Error(`Archive HTTP ${res.status}`);

  const json = (await res.json()) as {
    response?: {
      docs?: Array<{
        identifier?: string;
        title?: string | string[];
        creator?: string | string[];
        year?: string | number;
        description?: string | string[];
      }>;
    };
  };

  const docs = json.response?.docs ?? [];
  return docs
    .filter((d) => Boolean(d.identifier && d.title))
    .map((d) => {
      const id = String(d.identifier);
      const title = Array.isArray(d.title) ? d.title[0] : String(d.title);
      const author = Array.isArray(d.creator)
        ? d.creator.join('، ')
        : d.creator
          ? String(d.creator)
          : 'مكتبة التراث الإسلامي';
      const descRaw = Array.isArray(d.description)
        ? d.description[0]
        : d.description ?? '';
      const descClean = String(descRaw)
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180);
      const cat = guessCategoryFromText(`${title} ${author} ${descClean}`);
      return {
        id: `ia-${id}`,
        title: title.trim(),
        author: author.trim(),
        category: cat.id,
        categoryLabel: cat.label,
        year: d.year ? String(d.year) : undefined,
        description: descClean || undefined,
        source: 'archive' as const,
        archiveIdentifier: id,
        readerUrl: `https://archive.org/embed/${encodeURIComponent(id)}`,
        coverUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`,
      };
    });
}

async function searchOpenLibraryBooks(
  query: string,
  limit = 10
): Promise<IslamicBookItem[]> {
  const clean = query.trim();
  if (!clean) return [];

  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(
    clean
  )}&language=ara&limit=${limit}&fields=key,title,author_name,first_publish_year,cover_i,ia`;

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`OpenLibrary HTTP ${res.status}`);

  const json = (await res.json()) as {
    docs?: Array<{
      key?: string;
      title?: string;
      author_name?: string[];
      first_publish_year?: number;
      cover_i?: number;
      ia?: string[];
    }>;
  };

  return (json.docs ?? [])
    .filter((d) => Boolean(d.key && d.title))
    .map((d) => {
      const iaId = Array.isArray(d.ia) ? d.ia[0] : undefined;
      const author = Array.isArray(d.author_name)
        ? d.author_name.slice(0, 2).join('، ')
        : 'مؤلف عربي';
      const cat = guessCategoryFromText(`${d.title} ${author}`);
      return {
        id: `ol-${String(d.key).replace(/\W+/g, '-')}`,
        title: String(d.title).trim(),
        author,
        category: cat.id,
        categoryLabel: cat.label,
        year: d.first_publish_year ? String(d.first_publish_year) : undefined,
        source: 'openlibrary' as const,
        openLibraryKey: d.key,
        archiveIdentifier: iaId,
        readerUrl: iaId
          ? `https://archive.org/embed/${encodeURIComponent(iaId)}`
          : `https://openlibrary.org${d.key}`,
        coverUrl: d.cover_i
          ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`
          : undefined,
      };
    });
}

/**
 * Combined search across Internet Archive API + Open Library API,
 * filtered for Arabic & Islamic books, deduplicated by normalized title.
 */
export async function searchIslamicBooks(
  rawQuery: string,
  category?: BookCategoryId
): Promise<IslamicBookItem[]> {
  const catMeta = BOOK_CATEGORIES.find((c) => c.id === category);
  const query = rawQuery.trim() || catMeta?.query || 'القرآن السيرة الفقه الحديث';

  const [iaRes, olRes] = await Promise.allSettled([
    searchInternetArchiveBooks(query, 18),
    searchOpenLibraryBooks(query, 10),
  ]);

  const combined: IslamicBookItem[] = [];
  if (iaRes.status === 'fulfilled') combined.push(...iaRes.value);
  if (olRes.status === 'fulfilled') combined.push(...olRes.value);

  const seen = new Set<string>();
  const deduped: IslamicBookItem[] = [];
  for (const book of combined) {
    const key = normalizeBookTitle(book.title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(book);
  }

  return deduped;
}
