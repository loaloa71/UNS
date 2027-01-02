export interface MuezzinVoice {
  id: string;
  name: string;
  location: string;
  toneNote: string;
  rawSoundFile: string;
  audioUrl: string; // Direct MP3 URL (matched to Kiwifu/adhan-mp3 when available)
  searchKeyword: string; // Keyword for smart Archive auto-resolver fallback
  repoMatchTokens: string[]; // Tokens to match against Kiwifu/adhan-mp3 filenames
  previewFreqs: number[];
}

export interface RepoAdhanItem {
  id: string;
  fileName: string;
  name: string;
  audioUrl: string;
  searchText: string;
}

export interface SelectedMuezzinMeta {
  id: string;
  name: string;
  audioUrl: string;
}

export interface PlayableAdhanInput {
  id: string;
  audioUrl: string;
  searchKeyword?: string;
  allowArchiveFallback?: boolean;
}

const CACHE_KEY_PREFIX = 'uns_resolved_adhan_url_v1_';
export const ADHAN_REPO_CACHE_KEY = 'adhan_repo_files_v1';
const SELECTED_MUEZZIN_STORAGE_KEY = 'uns_selected_muezzin_v1';
const ADHAN_GITHUB_API_URL =
  'https://api.github.com/repos/Kiwifu/adhan-mp3/contents';

export function saveSelectedMuezzin(meta: SelectedMuezzinMeta): void {
  try {
    window.localStorage.setItem(
      SELECTED_MUEZZIN_STORAGE_KEY,
      JSON.stringify(meta)
    );
  } catch {
    // ignore storage errors
  }
}

export function getSelectedMuezzin(): SelectedMuezzinMeta | null {
  try {
    const raw = window.localStorage.getItem(SELECTED_MUEZZIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SelectedMuezzinMeta>;
    if (
      parsed &&
      typeof parsed.id === 'string' &&
      typeof parsed.name === 'string' &&
      typeof parsed.audioUrl === 'string' &&
      /^https?:\/\//i.test(parsed.audioUrl)
    ) {
      return {
        id: parsed.id,
        name: parsed.name,
        audioUrl: parsed.audioUrl,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function formatRepoAdhanDisplayName(fileName: string): string {
  return fileName
    .replace(/\.mp3$/i, '')
    .replace(/[_\s-]+HQ$/i, '')
    .replace(/_HQ(?=[_\s-]|$)/gi, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s*-\s*/g, ' — ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[_-]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// Comprehensive bilingual keyword map (Arabic -> English filename equivalents)
export const ARABIC_TO_ENGLISH_MUEZZIN_KEYWORDS: Record<string, string[]> = {
  المنشاوي: ['minshawi', 'minshawy'],
  منشاوي: ['minshawi', 'minshawy'],
  السديس: ['sudais', 'sudaes'],
  سديس: ['sudais', 'sudaes'],
  الشريم: ['shuraim', 'shureim'],
  شريم: ['shuraim', 'shureim'],
  المعيقلي: ['muaiqly', 'muaikly', 'maher'],
  معيقلي: ['muaiqly', 'muaikly', 'maher'],
  ماهر: ['maher', 'muaiqly'],
  البنا: ['banna'],
  بنا: ['banna'],
  الحصري: ['hussary', 'husary', 'husari'],
  حصري: ['hussary', 'husary', 'husari'],
  النقشبندي: ['nakshabandi', 'naqshbandi', 'naqshabandi'],
  نقشبندي: ['nakshabandi', 'naqshbandi', 'naqshabandi'],
  رفعت: ['refaat', 'rifaat', 'rifat'],
  'محمد رفعت': ['refaat', 'rifaat'],
  'عبد الباسط': ['abdulbasit', 'abdelbasit', 'abdul basit', 'basit'],
  عبدالباسط: ['abdulbasit', 'abdelbasit', 'abdul basit', 'basit'],
  باسط: ['basit', 'abdulbasit'],
  العفاسي: ['afasy', 'alafasy', 'mishary', 'mishari'],
  عفاسي: ['afasy', 'alafasy', 'mishary', 'mishari'],
  مشاري: ['mishary', 'mishari', 'afasy', 'alafasy'],
  القطامي: ['qatami', 'qattami', 'nasser'],
  قطامي: ['qatami', 'qattami', 'nasser'],
  'ناصر القطامي': ['qatami', 'qattami', 'nasser'],
  الدوسري: ['dosari', 'dossari', 'dosry', 'yasser'],
  دوسري: ['dosari', 'dossari', 'dosry', 'yasser'],
  'ياسر الدوسري': ['dosari', 'dossari', 'yasser'],
  الجهني: ['juhany', 'juhani', 'johany'],
  جهني: ['juhany', 'juhani', 'johany'],
  تركيا: ['turkey', 'turkish', 'turk', 'istanbul'],
  تركي: ['turkey', 'turkish', 'turk', 'istanbul'],
  اسطنبول: ['istanbul', 'turkey'],
  مصر: ['egypt', 'egyptian', 'cairo', 'misr'],
  مصري: ['egypt', 'egyptian', 'cairo'],
  القاهره: ['cairo', 'egypt'],
  مكه: ['makkah', 'mecca', 'makka', 'haram'],
  مكي: ['makkah', 'mecca', 'makki'],
  'الحرم المكي': ['makkah', 'mecca', 'haram'],
  الحرم: ['haram', 'makkah', 'madinah'],
  المدينه: ['madinah', 'medina', 'madina', 'nabawi'],
  مدني: ['madinah', 'medina', 'madani'],
  النبوي: ['madinah', 'medina', 'nabawi'],
  'المسجد النبوي': ['madinah', 'medina', 'nabawi'],
  الاقصي: ['aqsa', 'quds', 'jerusalem', 'palestine'],
  اقصي: ['aqsa', 'quds', 'jerusalem'],
  القدس: ['aqsa', 'quds', 'jerusalem'],
  فلسطين: ['palestine', 'aqsa'],
  فجر: ['fajr'],
  الفجر: ['fajr'],
  ملا: ['mulla', 'mullah', 'ali'],
  'علي ملا': ['mulla', 'mullah', 'ali'],
  'علي احمد ملا': ['mulla', 'mullah', 'ali'],
  حضراوي: ['hadrawi', 'farooq', 'farouk'],
  فاروق: ['hadrawi', 'farooq', 'farouk'],
  بخاري: ['bukhari', 'essam', 'isam'],
  دمشق: ['damascus', 'syria', 'sham', 'umayyad'],
  الاموي: ['umayyad', 'damascus'],
  سوريا: ['syria', 'damascus'],
  الشام: ['sham', 'syria', 'damascus'],
  المغرب: ['morocco', 'maghreb', 'maghrib', 'maroc'],
  مغربي: ['morocco', 'maghreb', 'maroc'],
  الزهراني: ['zahrani', 'mansoor', 'mansour'],
  زهراني: ['zahrani', 'mansoor', 'mansour'],
  منصور: ['mansoor', 'mansour', 'zahrani'],
  الكويت: ['kuwait'],
  السعوديه: ['saudi'],
  العراق: ['iraq', 'baghdad'],
  بغداد: ['baghdad', 'iraq'],
  الجزائر: ['algeria', 'alger'],
  تونس: ['tunisia', 'tunis'],
  اليمن: ['yemen'],
  عمان: ['oman'],
  الاردن: ['jordan'],
  لبنان: ['lebanon'],
  السودان: ['sudan'],
  ليبيا: ['libya'],
  ايران: ['iran'],
  اندونيسيا: ['indonesia'],
  ماليزيا: ['malaysia'],
  باكستان: ['pakistan'],
  الهند: ['india'],
  البوسنه: ['bosnia'],
  لندن: ['london'],
  الغامدي: ['ghamdi', 'ghamidi'],
  العجمي: ['ajmi', 'ajamy'],
  الطبلاوي: ['tablawi', 'tablawy'],
  'مصطفي اسماعيل': ['mustafa', 'ismail'],
  العتيبي: ['otaibi', 'utaybi'],
  الشاطري: ['shatri', 'shatree'],
  اللحيدان: ['luhaidan', 'luhaydan'],
  الجليل: ['jalil', 'jaleel'],
  'ادريس ابكر': ['idris', 'abkar'],
  الحذيفي: ['hudhaifi', 'hudaifi'],
  الكلباني: ['kalbani'],
  بليله: ['balilah', 'balila'],
  بدير: ['budair'],
  'محمد ايوب': ['ayyub', 'ayoub'],
  خياط: ['khayyat'],
  هزاع: ['hazza'],
  البلوشي: ['balushi', 'bloshi'],
  سالم: ['salem', 'salim'],
  خالد: ['khalid', 'khaled'],
  عمر: ['omar', 'umar'],
  يوسف: ['yusuf', 'youssef'],
  احمد: ['ahmad', 'ahmed'],
  محمد: ['mohamed', 'muhammad', 'mohammed'],
  ابراهيم: ['ibrahim', 'ebrahim'],
  عثماني: ['ottoman', 'turkey', 'istanbul'],
  حجازي: ['hijaz', 'hijazi', 'makkah'],
  كردي: ['kurdi', 'kurdish'],
  صبا: ['saba'],
};

interface GitHubContentFile {
  name?: string;
  type?: string;
  download_url?: string | null;
}

function buildRepoAdhanItem(fileName: string, downloadUrl: string): RepoAdhanItem {
  const displayName = formatRepoAdhanDisplayName(fileName);
  const searchText = normalizeSearchText(`${displayName} ${fileName}`);
  return {
    id: `repo:${fileName}`,
    fileName,
    name: displayName,
    audioUrl: downloadUrl,
    searchText,
  };
}

export function getCachedGlobalAdhanRepo(): RepoAdhanItem[] {
  try {
    const raw = window.localStorage.getItem(ADHAN_REPO_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry) => {
        if (!entry || typeof entry !== 'object') return null;
        const item = entry as Partial<RepoAdhanItem> & { download_url?: string };
        const fileName = item.fileName || item.name || '';
        const url = item.audioUrl || item.download_url || '';
        if (!fileName || !url || !/^https?:\/\//i.test(url)) return null;
        return buildRepoAdhanItem(fileName, url);
      })
      .filter((x): x is RepoAdhanItem => x !== null);
  } catch {
    return [];
  }
}

export async function fetchGlobalAdhanRepo(
  forceRefresh = false
): Promise<RepoAdhanItem[]> {
  const cached = getCachedGlobalAdhanRepo();
  if (!forceRefresh && cached.length > 0) {
    return cached;
  }

  try {
    const res = await fetch(ADHAN_GITHUB_API_URL, {
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: 'application/vnd.github.v3+json' },
    });
    if (!res.ok) {
      return cached;
    }
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) {
      return cached;
    }

    const items: RepoAdhanItem[] = (data as GitHubContentFile[])
      .filter(
        (entry) =>
          (!entry.type || entry.type === 'file') &&
          typeof entry.name === 'string' &&
          entry.name.toLowerCase().endsWith('.mp3') &&
          typeof entry.download_url === 'string' &&
          entry.download_url.length > 0
      )
      .map((entry) =>
        buildRepoAdhanItem(entry.name as string, entry.download_url as string)
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'en'));

    if (items.length > 0) {
      try {
        window.localStorage.setItem(ADHAN_REPO_CACHE_KEY, JSON.stringify(items));
      } catch {
        // ignore quota issues
      }
      return items;
    }
    return cached;
  } catch {
    return cached;
  }
}

export function searchGlobalAdhans(
  repoItems: RepoAdhanItem[],
  rawQuery: string
): RepoAdhanItem[] {
  const normalized = normalizeSearchText(rawQuery);
  if (!normalized) return repoItems;

  // Collect exact phrase English equivalents if present
  const expandedGroups: string[][] = [];
  const phraseMatch = ARABIC_TO_ENGLISH_MUEZZIN_KEYWORDS[normalized];
  if (phraseMatch) {
    expandedGroups.push([normalized, ...phraseMatch]);
  } else {
    const words = normalized.split(' ').filter(Boolean);
    for (const word of words) {
      const candidates = new Set<string>([word]);
      const direct = ARABIC_TO_ENGLISH_MUEZZIN_KEYWORDS[word];
      if (direct) {
        for (const en of direct) candidates.add(normalizeSearchText(en));
      } else {
        // Partial Arabic keyword prefix/substring lookup for smoother typing
        for (const [arKey, enList] of Object.entries(
          ARABIC_TO_ENGLISH_MUEZZIN_KEYWORDS
        )) {
          if (arKey.includes(word) || (word.length >= 3 && word.includes(arKey))) {
            for (const en of enList) candidates.add(normalizeSearchText(en));
          }
        }
      }
      expandedGroups.push(Array.from(candidates));
    }
  }

  return repoItems.filter((item) =>
    expandedGroups.every((group) =>
      group.some((token) => item.searchText.includes(token))
    )
  );
}

export function matchFeaturedVoicesWithRepo(
  repoItems: RepoAdhanItem[]
): MuezzinVoice[] {
  if (repoItems.length === 0) return MUEZZIN_VOICES;

  return MUEZZIN_VOICES.map((voice) => {
    const tokens = voice.repoMatchTokens.map((t) => normalizeSearchText(t));
    // Prefer exact multi-token matches, then single token match
    const match =
      repoItems.find((item) =>
        tokens.every((tok) => item.searchText.includes(tok))
      ) ||
      repoItems.find((item) =>
        tokens.some((tok) => tok.length >= 4 && item.searchText.includes(tok))
      );

    if (match) {
      return {
        ...voice,
        audioUrl: match.audioUrl,
      };
    }
    return voice;
  });
}

export function getCachedOrPrimaryAudioUrl(input: PlayableAdhanInput): string {
  if (input.allowArchiveFallback === false) {
    return input.audioUrl;
  }
  try {
    const cached = window.localStorage.getItem(`${CACHE_KEY_PREFIX}${input.id}`);
    if (cached && /^https?:\/\//i.test(cached)) {
      return cached;
    }
  } catch {
    // ignore
  }
  return input.audioUrl;
}

export function cacheWorkingAudioUrl(voiceId: string, url: string): void {
  try {
    window.localStorage.setItem(`${CACHE_KEY_PREFIX}${voiceId}`, url);
  } catch {
    // ignore
  }
}

async function autoResolveArchiveMp3(keyword: string): Promise<string | null> {
  try {
    const searchUrl = `https://archive.org/advancedsearch.php?q=title:(adhan%20OR%20اذان%20OR%20أذان)%20AND%20(${encodeURIComponent(
      keyword
    )})%20AND%20mediatype:(audio)&fl=identifier&rows=3&output=json`;
    const res = await fetch(searchUrl, { signal: AbortSignal.timeout(7_000) });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      response?: { docs?: Array<{ identifier?: string }> };
    };
    const docs = json.response?.docs ?? [];
    for (const doc of docs) {
      if (!doc.identifier) continue;
      const metaRes = await fetch(
        `https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`,
        { signal: AbortSignal.timeout(6_000) }
      );
      if (!metaRes.ok) continue;
      const metaJson = (await metaRes.json()) as {
        files?: Array<{ name?: string; format?: string; size?: string | number }>;
      };
      const files = metaJson.files ?? [];
      const mp3 = files.find((f) => {
        const name = (f.name ?? '').toLowerCase();
        return name.endsWith('.mp3') && Number(f.size ?? 0) > 20_000;
      });
      if (mp3?.name) {
        const encoded = mp3.name
          .split('/')
          .map((seg) => encodeURIComponent(seg))
          .join('/');
        return `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encoded}`;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export const MUEZZIN_VOICES: MuezzinVoice[] = [
  {
    id: 'ali-mulla',
    name: 'علي أحمد ملا',
    location: 'أذان الحرم المكي',
    toneNote: 'مقام حجازي مهيب',
    rawSoundFile: 'adhan_ali_mulla.mp3',
    audioUrl:
      'https://archive.org/download/MakkahAzan/12th%20Nov%2009%20Isha%20Azan%20by%20Sheikh%20Ali%20Ahmed%20Mullah.mp3',
    searchKeyword: 'Ali Ahmed Mullah Makkah',
    repoMatchTokens: ['ali', 'mulla'],
    previewFreqs: [293.66, 329.63, 392.0, 369.99, 293.66],
  },
  {
    id: 'madinah-bukhari',
    name: 'أذان المسجد النبوي (عصام بخاري)',
    location: 'المدينة المنورة',
    toneNote: 'نبرة هادئة خاشعة',
    rawSoundFile: 'adhan_madinah.mp3',
    audioUrl:
      'https://archive.org/download/MakkahAzan/14th%20Nov%2009%20Madinah%20Fajr%20Azan.mp3',
    searchKeyword: 'Madinah Azan Bukhari',
    repoMatchTokens: ['madinah', 'bukhari'],
    previewFreqs: [261.63, 293.66, 329.63, 392.0, 329.63],
  },
  {
    id: 'afasy-adhan',
    name: 'مشاري راشد العفاسي',
    location: 'الكويت',
    toneNote: 'صوت عذب ونقي',
    rawSoundFile: 'adhan_afasy.mp3',
    audioUrl:
      'https://archive.org/download/adhan.notifications/Mishary_Rashid_al_Afasy_Fajr_Adhan.mp3',
    searchKeyword: 'Mishary Rashid al Afasy Adhan',
    repoMatchTokens: ['afasy'],
    previewFreqs: [311.13, 349.23, 392.0, 466.16, 392.0],
  },
  {
    id: 'nasir-qatami',
    name: 'ناصر القطامي',
    location: 'السعودية',
    toneNote: 'خشوع وتلاوة عذبة',
    rawSoundFile: 'adhan_qatami.mp3',
    audioUrl:
      'https://archive.org/download/adhan.notifications/Nasser_al_Qatami_Adhan.mp3',
    searchKeyword: 'Nasser al Qatami Adhan',
    repoMatchTokens: ['qatami'],
    previewFreqs: [293.66, 349.23, 440.0, 392.0, 293.66],
  },
  {
    id: 'mohamed-rifaat',
    name: 'محمد رفعت',
    location: 'أذان مصر التاريخي',
    toneNote: 'فريد وعريق',
    rawSoundFile: 'adhan_rifaat.mp3',
    audioUrl:
      'https://archive.org/download/Adhan_Mohamed_Refaat/Adhan_Mohamed_Refaat.mp3',
    searchKeyword: 'Mohamed Refaat Adhan',
    repoMatchTokens: ['refaat'],
    previewFreqs: [220.0, 246.94, 293.66, 329.63, 220.0],
  },
  {
    id: 'abdulbasit-adhan',
    name: 'عبد الباسط عبد الصمد',
    location: 'مصر',
    toneNote: 'أداء كلاسيكي مؤثر',
    rawSoundFile: 'adhan_abdulbasit.mp3',
    audioUrl:
      'https://archive.org/download/Adhan_Abdulbasit/Adhan_Abdulbasit.mp3',
    searchKeyword: 'Abdulbasit Adhan',
    repoMatchTokens: ['abdulbasit'],
    previewFreqs: [246.94, 293.66, 329.63, 369.99, 293.66],
  },
  {
    id: 'sayed-naqshbandi',
    name: 'سيد النقشبندي',
    location: 'مصر',
    toneNote: 'مقامات روحانية أصيلة',
    rawSoundFile: 'adhan_naqshbandi.mp3',
    audioUrl:
      'https://archive.org/download/Adhan_Naqshbandi/Adhan_Naqshbandi.mp3',
    searchKeyword: 'Naqshbandi Adhan',
    repoMatchTokens: ['nakshabandi'],
    previewFreqs: [196.0, 220.0, 261.63, 293.66, 196.0],
  },
  {
    id: 'mahmoud-husary',
    name: 'محمود خليل الحصري',
    location: 'مصر',
    toneNote: 'تجويد وإتقان رصين',
    rawSoundFile: 'adhan_husary.mp3',
    audioUrl:
      'https://archive.org/download/Adhan_Al_Husary/Adhan_Al_Husary.mp3',
    searchKeyword: 'Al Husary Adhan',
    repoMatchTokens: ['hussary'],
    previewFreqs: [261.63, 293.66, 349.23, 329.63, 261.63],
  },
  {
    id: 'farouk-hadrawi',
    name: 'فاروق حضراوي',
    location: 'الحرم المكي',
    toneNote: 'أداء حجازي أصيل',
    rawSoundFile: 'adhan_hadrawi.mp3',
    audioUrl:
      'https://archive.org/download/MakkahAzan/13th%20Nov%2009%20Friday%20Azan.mp3',
    searchKeyword: 'Farouk Hadrawi Makkah Azan',
    repoMatchTokens: ['hadrawi'],
    previewFreqs: [293.66, 369.99, 440.0, 392.0, 293.66],
  },
  {
    id: 'yasser-dosari',
    name: 'ياسر الدوسري',
    location: 'الحرم المكي',
    toneNote: 'نبرة مؤثرة وقوية',
    rawSoundFile: 'adhan_dosari.mp3',
    audioUrl:
      'https://archive.org/download/adhan.notifications/Yasser_al_Dosari_Adhan.mp3',
    searchKeyword: 'Yasser al Dosari Adhan',
    repoMatchTokens: ['dosari'],
    previewFreqs: [220.0, 293.66, 329.63, 392.0, 329.63],
  },
  {
    id: 'aqsa-adhan',
    name: 'أذان المسجد الأقصى',
    location: 'القدس الشريف',
    toneNote: 'نداء روحاني مميز',
    rawSoundFile: 'adhan_aqsa.mp3',
    audioUrl: 'https://archive.org/download/Adhan_Al_Aqsa/Adhan_Al_Aqsa.mp3',
    searchKeyword: 'Adhan Al Aqsa',
    repoMatchTokens: ['aqsa'],
    previewFreqs: [261.63, 329.63, 392.0, 440.0, 392.0],
  },
  {
    id: 'umayyad-damascus',
    name: 'أذان الجامع الأموي',
    location: 'دمشق (الشام)',
    toneNote: 'مقام حجازي شامي',
    rawSoundFile: 'adhan_damascus.mp3',
    audioUrl: 'https://archive.org/download/Adhan_Damascus/Adhan_Damascus.mp3',
    searchKeyword: 'Adhan Damascus Umayyad',
    repoMatchTokens: ['damascus', 'umayyad'],
    previewFreqs: [293.66, 329.63, 369.99, 392.0, 293.66],
  },
  {
    id: 'istanbul-sabah',
    name: 'أذان إسطنبول (تركيا)',
    location: 'الأسلوب العثماني',
    toneNote: 'مقام الصبا',
    rawSoundFile: 'adhan_istanbul.mp3',
    audioUrl: 'https://archive.org/download/Adhan_Istanbul/Adhan_Istanbul.mp3',
    searchKeyword: 'Adhan Istanbul Turkey',
    repoMatchTokens: ['istanbul', 'turkey'],
    previewFreqs: [220.0, 233.08, 261.63, 293.66, 220.0],
  },
  {
    id: 'maghreb-maliki',
    name: 'أذان المغرب (المالكي)',
    location: 'المغرب العربي',
    toneNote: 'نبرة هادئة مميزة',
    rawSoundFile: 'adhan_maghreb.mp3',
    audioUrl: 'https://archive.org/download/Adhan_Morocco/Adhan_Morocco.mp3',
    searchKeyword: 'Adhan Morocco Maliki',
    repoMatchTokens: ['morocco', 'maghreb'],
    previewFreqs: [261.63, 293.66, 329.63, 349.23, 261.63],
  },
  {
    id: 'mansour-zahrani',
    name: 'منصور الزهراني',
    location: 'السعودية',
    toneNote: 'صوت شجي وهادئ',
    rawSoundFile: 'adhan_zahrani.mp3',
    audioUrl:
      'https://archive.org/download/adhan.notifications/Mansoor_az_Zahrani_Adhan.mp3',
    searchKeyword: 'Mansoor az Zahrani Adhan',
    repoMatchTokens: ['zahrani'],
    previewFreqs: [293.66, 329.63, 392.0, 329.63, 293.66],
  },
  {
    id: 'fajr-special',
    name: 'أذان الفجر (الصلاة خير من النوم)',
    location: 'أذان فجر خاشع',
    toneNote: 'صلاة الفجر المباركة',
    rawSoundFile: 'adhan_fajr.mp3',
    audioUrl: 'https://archive.org/download/adhan.notifications/Fajr_Adhan.mp3',
    searchKeyword: 'Fajr Adhan As-salatu Khayrun Min An-nawm',
    repoMatchTokens: ['fajr'],
    previewFreqs: [220.0, 261.63, 329.63, 392.0, 220.0],
  },
];

let activeAudioStream: HTMLAudioElement | null = null;
let activeAudioStreamId: string | null = null;
let playbackToken = 0;

export function stopMuezzinAudioStream(): void {
  playbackToken += 1;
  if (activeAudioStream) {
    try {
      activeAudioStream.onplaying = null;
      activeAudioStream.onended = null;
      activeAudioStream.onerror = null;
      activeAudioStream.pause();
      activeAudioStream.removeAttribute('src');
      activeAudioStream.load();
    } catch {
      // ignore
    }
    activeAudioStream = null;
    activeAudioStreamId = null;
  }
}

export async function playMuezzinAudioStream(
  input: PlayableAdhanInput,
  callbacks: {
    onPlaying?: () => void;
    onEnded?: () => void;
    onError?: (errMsg: string) => void;
  }
): Promise<void> {
  if (activeAudioStreamId === input.id && activeAudioStream) {
    stopMuezzinAudioStream();
    callbacks.onEnded?.();
    return;
  }

  stopMuezzinAudioStream();
  const myToken = playbackToken;
  activeAudioStreamId = input.id;

  const allowFallback =
    input.allowArchiveFallback !== false && Boolean(input.searchKeyword);
  const streamUrl = getCachedOrPrimaryAudioUrl(input);

  const attemptPlay = (urlToPlay: string, isRetry: boolean) => {
    if (playbackToken !== myToken) return;

    // Fresh Audio element WITHOUT crossOrigin for seamless Android WebView playback
    const audio = new Audio(urlToPlay);
    audio.preload = 'auto';
    activeAudioStream = audio;

    audio.onplaying = () => {
      if (playbackToken !== myToken) return;
      callbacks.onPlaying?.();
    };

    audio.onended = () => {
      if (playbackToken !== myToken) return;
      stopMuezzinAudioStream();
      callbacks.onEnded?.();
    };

    const handleFailure = async (autoplayBlocked = false) => {
      if (playbackToken !== myToken) return;

      if (!isRetry && allowFallback && input.searchKeyword) {
        try {
          const resolved = await autoResolveArchiveMp3(input.searchKeyword);
          if (playbackToken !== myToken) return;
          if (resolved && resolved !== urlToPlay) {
            cacheWorkingAudioUrl(input.id, resolved);
            activeAudioStream?.pause();
            activeAudioStream = null;
            attemptPlay(resolved, true);
            return;
          }
        } catch {
          // ignore
        }
      }

      if (playbackToken !== myToken) return;
      stopMuezzinAudioStream();
      callbacks.onError?.(
        autoplayBlocked
          ? 'تعذر تشغيل الصوت. قد يكون المتصفح حظر التشغيل التلقائي — اضغط للتشغيل.'
          : 'تعذر تشغيل التسجيل الصوتي. تحقق من اتصال الإنترنت وحاول مرة أخرى.'
      );
    };

    audio.onerror = () => {
      void handleFailure(false);
    };

    try {
      audio.load();
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          void handleFailure(true);
        });
      }
    } catch {
      void handleFailure(false);
    }
  };

  attemptPlay(streamUrl, false);
}
