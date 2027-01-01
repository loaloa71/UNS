import { resolveApiUrl } from './apiBase';

export type PodcastCategoryId =
  | 'all'
  | 'tafsir'
  | 'seerah'
  | 'tazkiyah'
  | 'youth'
  | 'stories';

export interface PodcastCategoryOption {
  id: PodcastCategoryId;
  label: string;
  searchTerm: string;
}

export const PODCAST_CATEGORIES: PodcastCategoryOption[] = [
  { id: 'all', label: 'الكل', searchTerm: '' },
  { id: 'tafsir', label: 'تفسير', searchTerm: 'تفسير القرآن بودكاست' },
  { id: 'seerah', label: 'سيرة', searchTerm: 'السيرة النبوية بودكاست' },
  { id: 'tazkiyah', label: 'تزكية', searchTerm: 'تزكية النفس إيماني بودكاست' },
  { id: 'youth', label: 'بودكاست شبابي', searchTerm: 'بودكاست إسلامي شبابي وعي فاهم' },
  { id: 'stories', label: 'قصص', searchTerm: 'قصص الأنبياء والصحابة بودكاست' },
];

export interface ItunesPodcastShow {
  id: string;
  title: string;
  author: string;
  artworkUrl: string;
  feedUrl?: string;
  description?: string;
  trackCount?: number;
  category?: PodcastCategoryId;
  genreName?: string;
}

export interface LivePodcastEpisode {
  id: string;
  title: string;
  pubDate: string;
  description: string;
  audioUrl?: string;
  durationLabel: string;
  durationSec: number;
}

export interface PodcastSubscription {
  show: ItunesPodcastShow;
  lastSeenEpisodeId?: string;
  latestEpisodeId?: string;
  latestEpisodeTitle?: string;
  latestEpisodeDate?: string;
  hasNewEpisode: boolean;
  lastCheckedMs?: number;
  subscribedAtMs: number;
}

const SUBSCRIPTIONS_STORAGE_KEY = 'uns_podcast_subs_v1';

/** Curated diverse popular Islamic podcasts (shown immediately offline or before search). */
export const FEATURED_ISLAMIC_SHOWS: ItunesPodcastShow[] = [
  {
    id: 'show-waei',
    title: 'بودكاست وعي',
    author: 'أحمد عامر · شريف علي · حازم الصديق',
    artworkUrl: '/src/assets/images/podcast_waei_1798642708216.jpg',
    description: 'حوارات شبابية عميقة لبناء الوعي الديني والنفسي ومواجهة فتن العصر.',
    category: 'youth',
  },
  {
    id: 'show-eh-elmoshkela',
    title: 'بودكاست إيه المشكلة',
    author: 'ياسر ممدوح · أمير منير · محمد الغليظ',
    artworkUrl: '/src/assets/images/podcast_eh_elmoshkela_1798642708149.jpg',
    description: 'إجابات واقعية ومبسطة حول الشبهات والأزمات اليومية بروح هادئة.',
    category: 'youth',
  },
  {
    id: 'show-fahem',
    title: 'بودكاست فاهم',
    author: 'محمد الدشناوي ونخبة من الدعاة',
    artworkUrl: '/src/assets/images/podcast_fahem_1798642708955.jpg',
    description: 'لقاءات فكرية وتربوية تعين المسلم على فهم دينه وتزكية قلبه.',
    category: 'tazkiyah',
  },
  {
    id: 'show-amjad-samir',
    title: 'الشيخ أمجد سمير',
    author: 'الشيخ أمجد سمير',
    artworkUrl: '/src/assets/images/faith_library_banner_1798652522721.jpg',
    description: 'دروس مؤثرة ومواعظ في السيرة، التزكية، وحسن الظن بالله.',
    category: 'tazkiyah',
  },
  {
    id: 'show-majalis-quran',
    title: 'مجالس القرآن والتفسير',
    author: 'تدبر وتفسير آيات الذكر الحكيم',
    artworkUrl: '/src/assets/images/podcast_fahem_1798642708955.jpg',
    description: 'وقفات إيمانية ومعانٍ مبسطة لتدبر القرآن الكريم وتطبيقه في الحياة.',
    category: 'tafsir',
  },
  {
    id: 'show-seerah-raheeq',
    title: 'بودكاست السيرة النبوية',
    author: 'سلسلة دروس في السيرة العطرة',
    artworkUrl: '/src/assets/images/faith_library_banner_1798652522721.jpg',
    description: 'رحلة زمنية مشوقة في سيرة النبي ﷺ ودروسها التربوية للمعاصرين.',
    category: 'seerah',
  },
  {
    id: 'show-qisas-anbiya',
    title: 'قصص الأنبياء والصحابة',
    author: 'مختارات قصصية إيمانية',
    artworkUrl: '/src/assets/images/podcast_waei_1798642708216.jpg',
    description: 'مواقف خالدة وقصص تربوية من حياة الأنبياء والصحابة الكرام.',
    category: 'stories',
  },
  {
    id: 'show-sohba',
    title: 'بودكاست صحبة',
    author: 'لقاءات إيمانية واجتماعية',
    artworkUrl: '/src/assets/images/podcast_eh_elmoshkela_1798642708149.jpg',
    description: 'حوارات هادئة حول الثبات، العلاقات الصالحة، والسكينة اليومية.',
    category: 'tazkiyah',
  },
];

const RELIGIOUS_GENRE_KEYWORDS = [
  'religion',
  'spirituality',
  'islam',
  'muslim',
  'education',
  'society',
  'self-improvement',
  'history',
  'philosophy',
];

const RELIGIOUS_TEXT_KEYWORDS = [
  'قرآن',
  'القرآن',
  'تفسير',
  'سيرة',
  'السيرة',
  'نبوية',
  'تزكية',
  'حديث',
  'فقه',
  'إسلام',
  'اسلام',
  'إيمان',
  'ايمان',
  'دين',
  'ديني',
  'دعاء',
  'أذكار',
  'اذكار',
  'صحابة',
  'الصحابة',
  'أنبياء',
  'الانبياء',
  'تدبر',
  'شيخ',
  'دكتور',
  'وعي',
  'فاهم',
  'المشكلة',
  'أمجد',
  'امجد',
  'مسلم',
  'دروس',
  'خطب',
  'مواعظ',
  'تربوي',
  'قصص',
  'allah',
  'quran',
  'islam',
  'islamic',
  'sunnah',
  'seerah',
  'tafsir',
  'hadith',
  'muslim',
  'dua',
  'fiqh',
  'prophet',
  'ramadan',
  'faith',
  'reminder',
  'dawah',
];

function isLikelyReligiousOrEducational(item: {
  collectionName: string;
  artistName?: string;
  primaryGenreName?: string;
  genres?: string[];
}): boolean {
  const genreBlob = [item.primaryGenreName ?? '', ...(item.genres ?? [])]
    .join(' ')
    .toLowerCase();
  if (RELIGIOUS_GENRE_KEYWORDS.some((kw) => genreBlob.includes(kw))) {
    return true;
  }
  const textBlob = `${item.collectionName} ${item.artistName ?? ''}`.toLowerCase();
  return RELIGIOUS_TEXT_KEYWORDS.some((kw) => textBlob.includes(kw));
}

function isSafeArtworkUrl(url?: string): string {
  if (!url) return '/src/assets/images/podcast_fahem_1798642708955.jpg';
  if (url.startsWith('/') || /^https?:\/\//i.test(url)) return url;
  return '/src/assets/images/podcast_fahem_1798642708955.jpg';
}

/**
 * Global podcast search via iTunes Search API, filtered & prioritized for Islamic,
 * religious, and educational podcasts worldwide.
 */
export async function searchItunesPodcasts(
  term: string,
  options?: { strictFilter?: boolean; limit?: number }
): Promise<ItunesPodcastShow[]> {
  const q = term.trim();
  if (!q) return FEATURED_ISLAMIC_SHOWS;

  const limit = Math.min(40, Math.max(10, options?.limit ?? 25));
  const url = `https://itunes.apple.com/search?media=podcast&entity=podcast&limit=${limit}&term=${encodeURIComponent(
    q
  )}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`iTunes API HTTP ${res.status}`);

  const json = (await res.json()) as {
    results?: Array<{
      collectionId: number;
      collectionName: string;
      artistName?: string;
      artworkUrl600?: string;
      artworkUrl100?: string;
      feedUrl?: string;
      trackCount?: number;
      primaryGenreName?: string;
      genres?: string[];
    }>;
  };

  const rawResults = (json.results ?? []).filter((item) =>
    Boolean(item.collectionName && item.collectionId)
  );

  const filtered = rawResults.filter(isLikelyReligiousOrEducational);
  const chosen =
    filtered.length > 0
      ? filtered
      : options?.strictFilter
        ? []
        : rawResults;

  // Sort shows that have a live RSS feedUrl first
  chosen.sort((a, b) => Number(Boolean(b.feedUrl)) - Number(Boolean(a.feedUrl)));

  return chosen.map((item) => ({
    id: `itunes-${item.collectionId}`,
    title: item.collectionName,
    author: item.artistName ?? 'بودكاست ديني',
    artworkUrl: isSafeArtworkUrl(item.artworkUrl600 ?? item.artworkUrl100),
    feedUrl: item.feedUrl,
    trackCount: item.trackCount,
    genreName: item.primaryGenreName,
    description: item.primaryGenreName
      ? `التصنيف: ${item.primaryGenreName}${item.trackCount ? ` · ${item.trackCount} حلقة` : ''}`
      : item.trackCount
        ? `${item.trackCount} حلقة متاحة`
        : undefined,
  }));
}

function stripHtml(raw: string): string {
  return raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Fetches live episodes ordered newest-to-oldest from a podcast RSS feed.
 * Uses the app's CORS-free server proxy (/api/podcasts/rss) first, then falls back to rss2json.
 */
export async function fetchPodcastFeedEpisodes(
  feedUrl: string
): Promise<LivePodcastEpisode[]> {
  // 1) Primary: reliable server-side RSS XML proxy (no CORS issues, full newest-first sort)
  try {
    const proxyRes = await fetch(
      resolveApiUrl(`/api/podcasts/rss?url=${encodeURIComponent(feedUrl)}`),
      { signal: AbortSignal.timeout(12_000) }
    );
    if (proxyRes.ok) {
      const data = (await proxyRes.json()) as {
        episodes?: LivePodcastEpisode[];
      };
      if (Array.isArray(data.episodes) && data.episodes.length > 0) {
        return data.episodes;
      }
    }
  } catch {
    // Fall through to rss2json bridge
  }

  // 2) Fallback: rss2json bridge
  const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(
    feedUrl
  )}`;
  const res = await fetch(apiUrl, { signal: AbortSignal.timeout(12_000) });
  if (!res.ok) throw new Error(`RSS fetch HTTP ${res.status}`);

  const json = (await res.json()) as {
    status: string;
    items?: Array<{
      guid?: string;
      title: string;
      pubDate?: string;
      description?: string;
      enclosure?: { link?: string; duration?: number };
    }>;
  };

  if (json.status !== 'ok' || !Array.isArray(json.items)) {
    throw new Error('RSS parse failed');
  }

  const parsed = json.items.slice(0, 25).map((ep, idx) => {
    const durSec =
      typeof ep.enclosure?.duration === 'number' && ep.enclosure.duration > 0
        ? Math.round(ep.enclosure.duration)
        : 1800;
    const mins = Math.max(1, Math.round(durSec / 60));
    const ts = ep.pubDate ? Date.parse(ep.pubDate) : 0;
    return {
      id: ep.guid ?? `rss-ep-${idx}`,
      title: ep.title,
      pubDate: ep.pubDate ? ep.pubDate.slice(0, 10) : '',
      description: stripHtml(ep.description ?? '').slice(0, 200),
      audioUrl:
        ep.enclosure?.link && /^https?:\/\//i.test(ep.enclosure.link)
          ? ep.enclosure.link
          : undefined,
      durationLabel: `${mins} د`,
      durationSec: durSec,
      ts: Number.isFinite(ts) ? ts : 0,
    };
  });

  parsed.sort((a, b) => b.ts - a.ts);
  return parsed.map(({ ts: _ts, ...rest }) => rest);
}

/* ──────────────── Podcast Subscriptions & New Episode Tracking ──────────────── */

export function loadPodcastSubscriptions(): Record<string, PodcastSubscription> {
  try {
    const raw = window.localStorage.getItem(SUBSCRIPTIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PodcastSubscription>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePodcastSubscriptions(
  map: Record<string, PodcastSubscription>
): void {
  try {
    window.localStorage.setItem(SUBSCRIPTIONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function togglePodcastSubscription(
  current: Record<string, PodcastSubscription>,
  show: ItunesPodcastShow
): { next: Record<string, PodcastSubscription>; subscribed: boolean } {
  const copy = { ...current };
  if (copy[show.id]) {
    delete copy[show.id];
    savePodcastSubscriptions(copy);
    return { next: copy, subscribed: false };
  }
  copy[show.id] = {
    show,
    hasNewEpisode: false,
    subscribedAtMs: Date.now(),
  };
  savePodcastSubscriptions(copy);
  return { next: copy, subscribed: true };
}

export function markPodcastSubscriptionSeen(
  current: Record<string, PodcastSubscription>,
  show: ItunesPodcastShow,
  latestEpisode?: LivePodcastEpisode
): Record<string, PodcastSubscription> {
  const existing = current[show.id];
  if (!existing && !latestEpisode) return current;
  if (!existing) return current;
  const copy: Record<string, PodcastSubscription> = {
    ...current,
    [show.id]: {
      ...existing,
      show: { ...existing.show, feedUrl: show.feedUrl ?? existing.show.feedUrl },
      lastSeenEpisodeId: latestEpisode?.id ?? existing.latestEpisodeId ?? existing.lastSeenEpisodeId,
      latestEpisodeId: latestEpisode?.id ?? existing.latestEpisodeId,
      latestEpisodeTitle: latestEpisode?.title ?? existing.latestEpisodeTitle,
      latestEpisodeDate: latestEpisode?.pubDate ?? existing.latestEpisodeDate,
      hasNewEpisode: false,
      lastCheckedMs: Date.now(),
    },
  };
  savePodcastSubscriptions(copy);
  return copy;
}

/**
 * Resolves a podcast's RSS feedUrl (via iTunes Search API if missing) and returns
 * the feedUrl alongside newest-first episodes.
 */
export async function resolveAndFetchShowEpisodes(
  show: ItunesPodcastShow
): Promise<{ feedUrl?: string; episodes: LivePodcastEpisode[] }> {
  let feedUrl = show.feedUrl;
  if (!feedUrl) {
    const matches = await searchItunesPodcasts(show.title, { limit: 10 });
    feedUrl = matches.find((m) => m.feedUrl)?.feedUrl;
  }
  if (!feedUrl) {
    return { feedUrl: undefined, episodes: [] };
  }
  const episodes = await fetchPodcastFeedEpisodes(feedUrl);
  return { feedUrl, episodes };
}
