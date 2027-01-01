import 'dotenv/config';
import express, { Request, Response } from 'express';
import dns from 'dns/promises';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-2.5-flash';
const PORT = Number(process.env.PORT || 3000);

// ────────────────────────────────────────────────────────────────
// Automatic API Key Rotation Pool (Server-Side Only)
// Supports GEMINI_API_KEYS (comma, semicolon, space, or newline separated),
// GEMINI_API_KEY, and any GEMINI_API_KEY_2, GEMINI_API_KEY_3, ... env vars.
// ────────────────────────────────────────────────────────────────
function loadApiKeyPool(): string[] {
  const candidates: string[] = [];

  if (process.env.GEMINI_API_KEYS) {
    for (const part of process.env.GEMINI_API_KEYS.split(/[\r\n,;]+/)) {
      candidates.push(part.trim());
    }
  }

  if (process.env.VITE_GEMINI_API_KEYS) {
    for (const part of process.env.VITE_GEMINI_API_KEYS.split(/[\r\n,;]+/)) {
      candidates.push(part.trim());
    }
  }

  if (process.env.GEMINI_API_KEY) {
    candidates.push(process.env.GEMINI_API_KEY.trim());
  }

  if (process.env.VITE_GEMINI_API_KEY) {
    candidates.push(process.env.VITE_GEMINI_API_KEY.trim());
  }

  const numberedEntries = Object.keys(process.env)
    .filter((k) => /^GEMINI_API_KEY_\d+$/.test(k))
    .sort((a, b) => Number(a.split('_').pop()) - Number(b.split('_').pop()));

  for (const envName of numberedEntries) {
    const val = process.env[envName];
    if (val) candidates.push(val.trim());
  }

  const seen = new Set<string>();
  return candidates.filter((key) => {
    if (!key || key === 'MY_GEMINI_API_KEY' || key.length < 10) return false;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

let keyCursor = 0;
const keyCooldownUntil = new Map<string, number>();

function isQuotaError(err: unknown): boolean {
  const msg = String(
    err instanceof Error ? `${err.name} ${err.message}` : err
  ).toLowerCase();
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;
  return (
    status === 429 ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit')
  );
}

function isRotatableError(err: unknown): boolean {
  if (isQuotaError(err)) return true;
  const msg = String(
    err instanceof Error ? `${err.name} ${err.message}` : err
  ).toLowerCase();
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;

  if (status === 500 || status === 503 || status === 504) {
    return true;
  }
  return (
    msg.includes('overloaded') ||
    msg.includes('unavailable') ||
    msg.includes('timeout')
  );
}

function getPoolStatus() {
  const pool = loadApiKeyPool();
  const now = Date.now();
  let coolingDownCount = 0;
  for (const key of pool) {
    const until = keyCooldownUntil.get(key) ?? 0;
    if (until > now) coolingDownCount++;
  }
  return {
    pool,
    totalCount: pool.length,
    healthyCount: Math.max(0, pool.length - coolingDownCount),
    coolingDownCount,
  };
}

interface RotationResult<T> {
  value: T;
  keySlot: number;
  poolSize: number;
}

async function runWithKeyRotation<T>(
  operation: (ai: GoogleGenAI) => Promise<T>
): Promise<RotationResult<T>> {
  const pool = loadApiKeyPool();
  if (pool.length === 0) {
    const configErr = new Error(
      'لم يتم ضبط مفاتيح Gemini على الخادم (GEMINI_API_KEY). أضف المفتاح في لوحة الأسرار بالخادم ثم أعد المحاولة.'
    ) as Error & { statusCode?: number };
    configErr.statusCode = 503;
    throw configErr;
  }

  const now = Date.now();
  const startIdx = keyCursor % pool.length;

  // Prefer healthy keys first, then fall back to cooling-down keys as a last resort
  const orderedIndices: number[] = [];
  const coolingIndices: number[] = [];
  for (let offset = 0; offset < pool.length; offset++) {
    const idx = (startIdx + offset) % pool.length;
    const until = keyCooldownUntil.get(pool[idx]) ?? 0;
    if (until <= now) {
      orderedIndices.push(idx);
    } else {
      coolingIndices.push(idx);
    }
  }
  const attemptOrder = [...orderedIndices, ...coolingIndices];

  let lastError: unknown = null;

  for (let attempt = 0; attempt < attemptOrder.length; attempt++) {
    const idx = attemptOrder[attempt];
    const apiKey = pool[idx];
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    try {
      const value = await operation(ai);
      // Clear cooldown & advance round-robin cursor on success
      keyCooldownUntil.delete(apiKey);
      keyCursor = (idx + 1) % pool.length;
      return { value, keySlot: idx + 1, poolSize: pool.length };
    } catch (err) {
      lastError = err;
      if (isQuotaError(err)) {
        // Put exhausted key into quiet cooldown so next calls skip it instantly
        const msg = String(err instanceof Error ? err.message : err).toLowerCase();
        const cooldownMs = msg.includes('day') || msg.includes('daily') ? 5 * 60_000 : 60_000;
        keyCooldownUntil.set(apiKey, Date.now() + cooldownMs);
      }
      if (!isRotatableError(err) || attempt === attemptOrder.length - 1) {
        break;
      }
      // Small quiet backoff before silently switching to the next key
      await new Promise((r) => setTimeout(r, 250 * Math.min(attempt + 1, 4)));
    }
  }

  const msg =
    lastError instanceof Error
      ? lastError.message
      : 'تعذر الاتصال بخدمة الذكاء الاصطناعي حالياً';
  const wrapped = new Error(msg) as Error & { statusCode?: number };
  wrapped.statusCode = isRotatableError(lastError) ? 429 : 500;
  throw wrapped;
}

function sendApiError(res: Response, err: unknown) {
  const statusCode =
    typeof err === 'object' && err !== null && 'statusCode' in err
      ? Number((err as { statusCode?: unknown }).statusCode)
      : 500;
  const message =
    err instanceof Error ? err.message : 'حدث خطأ غير متوقع في الخادم.';
  res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
    error: message,
  });
}

function parseMimeType(raw?: string): string {
  if (!raw || typeof raw !== 'string') return 'audio/mp3';
  const clean = raw.split(';')[0].trim().toLowerCase();
  if (clean.startsWith('audio/') || clean.startsWith('video/')) {
    return clean;
  }
  return 'audio/mp3';
}

function extractJsonObject<T>(rawText: string): T {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    }
    throw new Error('تعذر قراءة صيغة الاختبار المُعادة من النموذج.');
  }
}

// ────────────────────────────────────────────────────────────────
// Safe Podcast RSS Feed Proxy Helpers (Blocks Private/Loopback IPs)
// ────────────────────────────────────────────────────────────────
function isBlockedIp(ip: string): boolean {
  const clean = ip.toLowerCase().trim();
  if (clean === '::1' || clean === '0:0:0:0:0:0:0:1' || clean === '::') return true;
  if (clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80:')) {
    return true;
  }
  const v4Mapped = clean.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  const ipv4 = v4Mapped ? v4Mapped[1] : clean;
  if (net.isIPv4(ipv4)) {
    const parts = ipv4.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }
  return false;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('رابط الخلاصة غير صالح.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('يُسمح فقط بروابط http و https.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new Error('الرابط غير مسموح به.');
  }
  if (net.isIP(host) && isBlockedIp(host)) {
    throw new Error('عنوان IP غير مسموح به.');
  }
  if (!net.isIP(host)) {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0 || records.some((r) => isBlockedIp(r.address))) {
      throw new Error('تعذر التحقق من أمان الرابط.');
    }
  }
  return parsed;
}

async function fetchRssXmlSafely(rawUrl: string): Promise<string> {
  let currentUrl = rawUrl;
  const maxRedirects = 3;
  const maxBytes = 4 * 1024 * 1024;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const safeUrl = await assertSafeExternalUrl(currentUrl);
    const resp = await fetch(safeUrl.toString(), {
      redirect: 'manual',
      headers: {
        'User-Agent': 'UNS-Podcast-Reader/1.0',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (resp.status >= 300 && resp.status < 400) {
      const loc = resp.headers.get('location');
      if (!loc || hop === maxRedirects) {
        throw new Error('تجاوز عدد التحويلات المسموح.');
      }
      currentUrl = new URL(loc, safeUrl).toString();
      continue;
    }

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }

    const reader = resp.body?.getReader();
    if (!reader) {
      const text = await resp.text();
      return text.slice(0, maxBytes);
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          void reader.cancel();
          break;
        }
        chunks.push(value);
      }
    }
    const merged = new Uint8Array(total > maxBytes ? maxBytes : total);
    let offset = 0;
    for (const chunk of chunks) {
      const remaining = merged.length - offset;
      if (remaining <= 0) break;
      const slice = chunk.length > remaining ? chunk.subarray(0, remaining) : chunk;
      merged.set(slice, offset);
      offset += slice.length;
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(merged);
  }
  throw new Error('تعذر جلب الخلاصة.');
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/g, '&');
}

function stripTagsPlain(input: string): string {
  return decodeXmlEntities(input)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractXmlTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? match[1].trim() : '';
}

function parseItunesDuration(raw: string): { seconds: number; label: string } {
  const clean = stripTagsPlain(raw);
  if (!clean) return { seconds: 1800, label: '30 د' };
  let sec = 0;
  if (clean.includes(':')) {
    const parts = clean.split(':').map((p) => Number(p.trim()));
    if (parts.every((n) => Number.isFinite(n) && n >= 0)) {
      if (parts.length === 3) sec = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else if (parts.length === 2) sec = parts[0] * 60 + parts[1];
    }
  } else if (/^\d+$/.test(clean)) {
    sec = Number(clean);
  }
  if (sec <= 0 || !Number.isFinite(sec)) sec = 1800;
  const totalMins = Math.max(1, Math.round(sec / 60));
  if (totalMins >= 60) {
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return { seconds: sec, label: m > 0 ? `${h} س ${m} د` : `${h} س` };
  }
  return { seconds: sec, label: `${totalMins} د` };
}

function parseSafeMediaUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const decoded = decodeXmlEntities(raw).trim();
  if (/^https?:\/\//i.test(decoded)) return decoded;
  return undefined;
}

function parseRssEpisodes(xml: string) {
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const parsed = itemMatches.slice(0, 40).map((itemXml, idx) => {
    const rawGuid = extractXmlTag(itemXml, 'guid');
    const rawTitle = extractXmlTag(itemXml, 'title');
    const rawPubDate = extractXmlTag(itemXml, 'pubDate');
    const rawDesc =
      extractXmlTag(itemXml, 'itunes:summary') ||
      extractXmlTag(itemXml, 'description') ||
      extractXmlTag(itemXml, 'content:encoded');
    const rawDur = extractXmlTag(itemXml, 'itunes:duration');

    const enclosureTag = itemXml.match(/<enclosure\b[^>]*>/i)?.[0] ?? '';
    const encUrlMatch = enclosureTag.match(/\burl\s*=\s*["']([^"']+)["']/i);
    const audioUrl = parseSafeMediaUrl(encUrlMatch?.[1]);

    const pubDateClean = stripTagsPlain(rawPubDate);
    const timestamp = pubDateClean ? Date.parse(pubDateClean) : NaN;
    const pubDateIso = Number.isFinite(timestamp)
      ? new Date(timestamp).toISOString().slice(0, 10)
      : '';
    const dur = parseItunesDuration(rawDur);
    const guid = stripTagsPlain(rawGuid) || audioUrl || `ep-${idx}-${rawTitle.slice(0, 20)}`;

    return {
      id: guid.slice(0, 180),
      title: stripTagsPlain(rawTitle) || 'حلقة بدون عنوان',
      pubDate: pubDateIso,
      pubDateMs: Number.isFinite(timestamp) ? timestamp : 0,
      description: stripTagsPlain(rawDesc).slice(0, 220),
      audioUrl,
      durationLabel: dur.label,
      durationSec: dur.seconds,
    };
  });

  parsed.sort((a, b) => b.pubDateMs - a.pubDateMs);
  return parsed.slice(0, 25).map(({ pubDateMs: _ts, ...ep }) => ep);
}

async function createServerApp() {
  const app = express();
  app.use(express.json({ limit: '60mb' }));

  // Allow standalone Capacitor Android/iOS WebView origins to call /api/*
  const allowedOrigins = new Set<string>([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
  ]);
  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // ignore malformed APP_URL
    }
  }
  app.use('/api', (req: Request, res: Response, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Health & key pool metadata (never reveals actual key values)
  app.get('/api/study/health', (_req: Request, res: Response) => {
    const status = getPoolStatus();
    res.json({
      ok: true,
      model: MODEL_NAME,
      keysConfigured: status.totalCount > 0,
      keyCount: status.totalCount,
      healthyKeyCount: status.healthyCount,
      coolingDownCount: status.coolingDownCount,
      rotationActive: status.totalCount > 1,
    });
  });

  // Safe CORS-free RSS feed reader for global podcast discovery & auto-refresh
  app.get('/api/podcasts/rss', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || rawUrl.length > 1000) {
      res.status(400).json({ error: 'رابط الخلاصة (RSS) مطلوب.' });
      return;
    }
    try {
      const xml = await fetchRssXmlSafely(rawUrl);
      const episodes = parseRssEpisodes(xml);
      res.setHeader('Cache-Control', 'public, max-age=180');
      res.json({ episodes });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر قراءة خلاصة البودكاست.';
      res.status(502).json({ error: msg });
    }
  });

  // Safe allowlisted PDF proxy for offline Islamic book downloads (archive.org / openlibrary.org)
  app.get('/api/library/book-pdf', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || rawUrl.length > 1500) {
      res.status(400).json({ error: 'رابط الكتاب مطلوب.' });
      return;
    }

    const isAllowedBookHost = (hostname: string) => {
      const h = hostname.toLowerCase();
      return (
        h === 'archive.org' ||
        h.endsWith('.archive.org') ||
        h === 'openlibrary.org' ||
        h.endsWith('.openlibrary.org')
      );
    };

    try {
      let currentUrl = rawUrl;
      const maxRedirects = 4;
      let upstream: globalThis.Response | null = null;

      for (let hop = 0; hop <= maxRedirects; hop++) {
        const parsed = await assertSafeExternalUrl(currentUrl);
        if (!isAllowedBookHost(parsed.hostname)) {
          res.status(403).json({ error: 'هذا المصدر غير مدعوم للتنزيل المباشر.' });
          return;
        }
        const resp = await fetch(parsed.toString(), {
          redirect: 'manual',
          headers: {
            'User-Agent': 'UNS-Islamic-Library/1.0',
            Accept: 'application/pdf, application/octet-stream;q=0.9, */*;q=0.5',
          },
          signal: AbortSignal.timeout(45_000),
        });
        if (resp.status >= 300 && resp.status < 400) {
          const loc = resp.headers.get('location');
          if (!loc || hop === maxRedirects) {
            throw new Error('تعذر تتبع رابط ملف PDF.');
          }
          currentUrl = new URL(loc, parsed).toString();
          continue;
        }
        upstream = resp;
        break;
      }

      if (!upstream || !upstream.ok) {
        res.status(502).json({ error: 'تعذر تحميل ملف PDF من المصدر حالياً.' });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'application/pdf';
      const contentLen = Number(upstream.headers.get('content-length') || '0');
      const maxPdfBytes = 65 * 1024 * 1024;
      if (contentLen > maxPdfBytes) {
        res.status(413).json({ error: 'حجم الكتاب كبير جداً للتخزين المحلي.' });
        return;
      }

      res.setHeader('Content-Type', contentType.includes('pdf') ? 'application/pdf' : contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');

      const reader = upstream.body?.getReader();
      if (!reader) {
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.send(buf);
        return;
      }

      let sentBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          sentBytes += value.byteLength;
          if (sentBytes > maxPdfBytes) {
            void reader.cancel();
            break;
          }
          res.write(Buffer.from(value));
        }
      }
      res.end();
    } catch (err) {
      if (!res.headersSent) {
        const msg = err instanceof Error ? err.message : 'تعذر تنزيل الكتاب.';
        res.status(502).json({ error: msg });
      } else {
        res.end();
      }
    }
  });

  // Full structured Islamic biography / story generator (cached in IndexedDB on client)
  app.post('/api/library/biography', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        name?: string;
        categoryLabel?: string;
        eraHint?: string;
      };
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
      const categoryLabel =
        typeof body.categoryLabel === 'string'
          ? body.categoryLabel.trim().slice(0, 80)
          : 'شخصية إسلامية';
      const eraHint =
        typeof body.eraHint === 'string' ? body.eraHint.trim().slice(0, 100) : '';

      if (name.length < 2) {
        res.status(400).json({ error: 'اكتب اسم الشخصية الإسلامية أولاً.' });
        return;
      }

      const schema = {
        type: 'object',
        properties: {
          title: { type: 'string' },
          era: { type: 'string' },
          upbringing: {
            type: 'array',
            items: { type: 'string' },
          },
          keyMoments: {
            type: 'array',
            items: { type: 'string' },
          },
          lessons: {
            type: 'array',
            items: { type: 'string' },
          },
          sources: { type: 'string' },
        },
        required: ['title', 'era', 'upbringing', 'keyMoments', 'lessons', 'sources'],
      };

      const prompt = [
        `اكتب سيرة وقصة كاملة ومفصلة وموثوقة باللغة العربية الفصحى الميسّرة عن: «${name}».`,
        `التصنيف: ${categoryLabel}.`,
        eraHint ? `معلومة إضافية: ${eraHint}.` : '',
        'التزم بالحياد العلمي والأدب الشرعي والتدرج الزمني، مع تقسيم المحتوى إلى:',
        '1. title: عنوان معبّر وشيّق يلخص مسيرة الشخصية.',
        '2. era: الحقبة الزمنية أو الوصف التعريفي المختصر.',
        '3. upbringing: مصفوفة من 2 إلى 3 فقرات غنية ومفصلة عن مولده/نشأته وبيئته وبدايات طلبه للعلم أو إيمانه.',
        '4. keyMoments: مصفوفة من 3 إلى 4 فقرات مفصلة عن أبرز مواقفه وأعماله ومآثره التاريخية والدعوية.',
        '5. lessons: مصفوفة من 4 إلى 5 دروس وعبر عملية مستفادة من سيرته.',
        '6. sources: إشارة مختصرة لمصادر السيرة والتاريخ المعتبرة (مثل البداية والنهاية، سير أعلام النبلاء، صحيح البخاري ومسلم، إلخ).',
      ]
        .filter(Boolean)
        .join('\n');

      const result = await runWithKeyRotation(async (ai) => {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction:
            'أنت باحث ومحرر متخصص في السيرة النبوية والتراجم الإسلامية. اعتمد الروايات الصحيحة والمشهورة في مصادر أهل السنة المعتبرة، واجتنب الإسرائيليات غير الثابتة والقصص المكذوبة، واكتب بأسلوب أدبي هادئ وعميق يناسب تطبيقاً إيمانياً.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          } as unknown as Record<string, unknown>,
          store: false,
        });
        return interaction.output_text ?? '{}';
      });

      const parsed = extractJsonObject<{
        title?: string;
        era?: string;
        upbringing?: string[];
        keyMoments?: string[];
        lessons?: string[];
        sources?: string;
      }>(result.value);

      const cleanList = (arr: unknown, fallback: string[]) =>
        Array.isArray(arr)
          ? arr
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .map((x) => x.trim())
              .slice(0, 6)
          : fallback;

      res.json({
        title: (parsed.title || `سيرة ${name}`).trim(),
        era: (parsed.era || eraHint || categoryLabel).trim(),
        upbringing: cleanList(parsed.upbringing, [
          `ترعرع ${name} في بيئة تركت بصمتها الواضحة في تكوينه العلمي والروحي.`,
        ]),
        keyMoments: cleanList(parsed.keyMoments, [
          `خلّدت كتب السيرة والتاريخ مواقف مضيئة لشخصية ${name} في خدمة الدين والأمة.`,
        ]),
        lessons: cleanList(parsed.lessons, [
          'الثبات على الحق والإخلاص في العمل سبب لبقاء الأثر الحسن.',
        ]),
        sources: (parsed.sources || 'مصادر السيرة والتراجم الإسلامية المعتبرة').trim(),
      });
    } catch (err) {
      sendApiError(res, err);
    }
  });

  // Tajweed & Qira'at Matn verses + explanation generator (cached in IndexedDB on client)
  app.post('/api/library/matn', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        title?: string;
        authorHint?: string;
        includeMoreHint?: string;
        fullChapters?: boolean;
      };
      const title =
        typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
      const authorHint =
        typeof body.authorHint === 'string'
          ? body.authorHint.trim().slice(0, 100)
          : '';
      const includeMoreHint =
        typeof body.includeMoreHint === 'string'
          ? body.includeMoreHint.trim().slice(0, 160)
          : '';
      const fullChapters = Boolean(body.fullChapters);

      if (title.length < 2) {
        res.status(400).json({ error: 'اكتب اسم المتن أو المنظومة أولاً.' });
        return;
      }

      const schema = {
        type: 'object',
        properties: {
          title: { type: 'string' },
          fullTitle: { type: 'string' },
          author: { type: 'string' },
          era: { type: 'string' },
          totalVersesLabel: { type: 'string' },
          summary: { type: 'string' },
          groups: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                heading: { type: 'string' },
                verses: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      number: { type: 'number' },
                      firstHalf: { type: 'string' },
                      secondHalf: { type: 'string' },
                    },
                    required: ['number', 'firstHalf', 'secondHalf'],
                  },
                },
                explanation: { type: 'string' },
              },
              required: ['heading', 'verses', 'explanation'],
            },
          },
        },
        required: [
          'title',
          'fullTitle',
          'author',
          'era',
          'totalVersesLabel',
          'summary',
          'groups',
        ],
      };

      const prompt = [
        `قدّم أبياتاً مشكّلة بالتشكيل الدقيق والكامل مع شرحها الكتابي المبسط لمتن علم التجويد أو القراءات: «${title}».`,
        authorHint ? `المؤلف المعروف: ${authorHint}.` : '',
        includeMoreHint ? `محاور أو أبواب مطلوبة: ${includeMoreHint}.` : '',
        'التزم بالدقة العلمية وضبط الشطور بالتشكيل الصحيح، وإذا لم تستحضر بيتاً حرفياً فاذكر المعنى الدقيق في الشرح ولا تختلق أبياتاً منسوبة للمؤلف.',
        fullChapters
          ? 'قسّم المتن إلى جميع أبوابه الرئيسية المتسلسلة (من 5 إلى 9 أبواب/مجموعات في groups)، واكتب في heading اسم الباب ورقم الأبيات، وفي verses الأبيات المشكّلة (حتى 12 بيتاً في كل باب)، وفي explanation شرحاً كتابياً مبسطاً وواضحاً لذلك الباب.'
          : 'قسّم النتيجة إلى 3 إلى 5 أبواب/مجموعات (groups)، في كل باب 3 إلى 6 أبيات مشكّلة (verses: number, firstHalf, secondHalf) متبوعة بشرح كتابي مبسط وواضح (explanation).',
      ]
        .filter(Boolean)
        .join('\n');

      const result = await runWithKeyRotation(async (ai) => {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction:
            'أنت مقرئ ومتخصص في علم التجويد والقراءات العشر ومتونها المنظومة. اكتب الأبيات الصحيحة مشكّلة بدقة مع شرح تعليمي سهل يناسب طلاب القرآن الكريم.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          } as unknown as Record<string, unknown>,
          store: false,
        });
        return interaction.output_text ?? '{}';
      });

      const parsed = extractJsonObject<{
        title?: string;
        fullTitle?: string;
        author?: string;
        era?: string;
        totalVersesLabel?: string;
        summary?: string;
        groups?: Array<{
          heading?: string;
          verses?: Array<{
            number?: number;
            firstHalf?: string;
            secondHalf?: string;
          }>;
          explanation?: string;
        }>;
      }>(result.value);

      const safeGroups = Array.isArray(parsed.groups)
        ? parsed.groups
            .map((g, gIdx) => {
              const verses = Array.isArray(g.verses)
                ? g.verses
                    .filter(
                      (v) =>
                        typeof v?.firstHalf === 'string' &&
                        v.firstHalf.trim().length > 0 &&
                        typeof v?.secondHalf === 'string' &&
                        v.secondHalf.trim().length > 0
                    )
                    .slice(0, fullChapters ? 16 : 8)
                    .map((v, vIdx) => ({
                      number:
                        Number.isFinite(v.number) && Number(v.number) > 0
                          ? Math.floor(Number(v.number))
                          : gIdx * 4 + vIdx + 1,
                      firstHalf: v.firstHalf!.trim(),
                      secondHalf: v.secondHalf!.trim(),
                    }))
                : [];
              if (verses.length === 0) return null;
              return {
                id: `ai-matn-g${gIdx + 1}-${Date.now()}`,
                heading: (g.heading || `أبيات من متن ${title}`).trim(),
                verses,
                explanation: (g.explanation || '').trim(),
              };
            })
            .filter((x): x is NonNullable<typeof x> => Boolean(x))
        : [];

      if (safeGroups.length === 0) {
        res.status(422).json({
          error: 'تعذّر استخراج أبيات موثقة لهذا المتن حالياً. جرّب كتابة الاسم المشهور للمتن.',
        });
        return;
      }

      res.json({
        title: (parsed.title || title).trim(),
        fullTitle: (parsed.fullTitle || title).trim(),
        author: (parsed.author || authorHint || 'من أعلام القراءات والتجويد').trim(),
        era: (parsed.era || 'تراث القراءات والتجويد').trim(),
        totalVersesLabel: (parsed.totalVersesLabel || 'متن منظوم').trim(),
        summary: (
          parsed.summary ||
          `منظومة علمية في أحكام التجويد والقراءات محفوظة للقراءة بدون إنترنت.`
        ).trim(),
        groups: safeGroups,
      });
    } catch (err) {
      sendApiError(res, err);
    }
  });

  // 1) Long audio chunk transcription (sequential 30-min chunks up to 6+ hours)
  app.post('/api/study/transcribe-chunk', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        mimeType?: string;
        dataBase64?: string;
        chunkIndex?: number;
        totalChunks?: number;
        fileName?: string;
      };

      const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
      if (!dataBase64) {
        res.status(400).json({ error: 'بيانات المقطع الصوتي مفقودة.' });
        return;
      }

      const mimeType = parseMimeType(body.mimeType);
      const chunkIndex = Number.isFinite(body.chunkIndex) ? Number(body.chunkIndex) : 0;
      const totalChunks = Number.isFinite(body.totalChunks) ? Number(body.totalChunks) : 1;
      const label = `الجزء ${chunkIndex + 1} من ${totalChunks}`;

      const result = await runWithKeyRotation(async (ai) => {
        const interaction = await ai.interactions.create({
          model: MODEL_NAME,
          input: [
            {
              type: 'text',
              text: `هذا ${label} من محاضرة صوتية تعليمية (${body.fileName ?? 'تسجيل صوتي'}). فرّغ الكلام بدقة كاملة وبأسلوب واضح ومنظم بفقرات مترابطة باللغة الأصلية للمحاضرة دون اختصار أو إضافة تعليقات خارجية.`,
            },
            {
              type: 'audio',
              mime_type: mimeType,
              data: dataBase64,
            },
          ],
          system_instruction:
            'أنت مفرّغ صوتيات أكاديمي دقيق. فرّغ المحتوى الصوتي كاملاً، مع الحفاظ على المصطلحات العلمية والآيات والأحاديث بدقة، وتقسيم النص إلى فقرات واضحة بعلامات ترقيم سليمة.',
          store: false,
        });
        return interaction.output_text ?? '';
      });

      res.json({
        transcript: result.value.trim(),
        chunkIndex,
        keySlotUsed: result.keySlot,
        poolSize: result.poolSize,
      });
    } catch (err) {
      sendApiError(res, err);
    }
  });

  // 2) Bullet-point summary in clear Arabic
  app.post('/api/study/summarize', async (req: Request, res: Response) => {
    try {
      const body = req.body as { transcript?: string; title?: string };
      const transcript = typeof body.transcript === 'string' ? body.transcript.trim() : '';
      if (transcript.length < 20) {
        res.status(400).json({ error: 'النص قصير جداً للتلخيص. أدخل تفريغ المحاضرة أولاً.' });
        return;
      }

      const clipped = transcript.slice(0, 180_000);
      const result = await runWithKeyRotation(async (ai) => {
        const interaction = await ai.interactions.create({
          model: MODEL_NAME,
          input: `عنوان المحاضرة: ${body.title ?? 'محاضرة دراسية'}\n\nفرّغ لنا هذا النص في تلخيص دراسي احترافي ومنظم في نقاط:\n1. الفكرة المحورية في سطرين.\n2. أهم المحاور والنقاط الرئيسية (نقاط واضحة ومحددة).\n3. المصطلحات أو التعريفات المهمة.\n4. خلاصة سريعة للمراجعة قبل الامتحان.\n\nالنص:\n${clipped}`,
          system_instruction:
            'أنت مساعد دراسي ذكي بأسلوب NotebookLM. اكتب بالعربية الفصحى السهلة والمرتبة بنقاط واضحة قابلة للمراجعة السريعة دون مقدمات طويلة.',
          store: false,
        });
        return interaction.output_text ?? '';
      });

      res.json({
        summary: result.value.trim(),
        keySlotUsed: result.keySlot,
        poolSize: result.poolSize,
      });
    } catch (err) {
      sendApiError(res, err);
    }
  });

  // 3) Interactive MCQ quiz with instant grading metadata
  app.post('/api/study/quiz', async (req: Request, res: Response) => {
    try {
      const body = req.body as { transcript?: string; questionCount?: number };
      const transcript = typeof body.transcript === 'string' ? body.transcript.trim() : '';
      if (transcript.length < 30) {
        res.status(400).json({ error: 'أضف نص المحاضرة أولاً لتوليد الأسئلة.' });
        return;
      }

      const count = Math.min(10, Math.max(3, Number(body.questionCount) || 5));
      const clipped = transcript.slice(0, 150_000);

      const schema = {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                options: {
                  type: 'array',
                  items: { type: 'string' },
                },
                correctIndex: { type: 'integer' },
                explanation: { type: 'string' },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['questions'],
      };

      const result = await runWithKeyRotation(async (ai) => {
        const interaction = await ai.interactions.create({
          model: MODEL_NAME,
          input: `أنشئ اختبار اختيار من متعدد مكوّن من ${count} أسئلة دقيقة تغطي أهم أفكار هذه المحاضرة. لكل سؤال 4 خيارات فقط، ومؤشر correctIndex من 0 إلى 3، وشرح مختصر وواضح للإجابة الصحيحة.\n\nالنص:\n${clipped}`,
          system_instruction:
            'أنت أستاذ جامعي محترف. التزم بالصيغة المطلوبة (JSON) واستخرج الأسئلة من النص نفسه بدقة.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          } as unknown as Record<string, unknown>,
          store: false,
        });
        return interaction.output_text ?? '{}';
      });

      const parsed = extractJsonObject<{
        questions: Array<{
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      }>(result.value);

      const cleanQuestions = (parsed.questions ?? [])
        .filter(
          (q) =>
            typeof q.question === 'string' &&
            Array.isArray(q.options) &&
            q.options.length >= 2 &&
            Number.isInteger(q.correctIndex)
        )
        .map((q) => ({
          question: q.question,
          options: q.options.slice(0, 4),
          correctIndex: Math.min(Math.max(0, q.correctIndex), Math.min(3, q.options.length - 1)),
          explanation: typeof q.explanation === 'string' ? q.explanation : '',
        }));

      res.json({
        questions: cleanQuestions,
        keySlotUsed: result.keySlot,
        poolSize: result.poolSize,
      });
    } catch (err) {
      sendApiError(res, err);
    }
  });

  // 4) Grounded lecture explanation chat (multi-turn, store: false)
  app.post('/api/study/chat', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        transcript?: string;
        messages?: Array<{ role: 'user' | 'assistant'; text: string }>;
        userMessage?: string;
      };

      const transcript = typeof body.transcript === 'string' ? body.transcript.trim() : '';
      const userMessage = typeof body.userMessage === 'string' ? body.userMessage.trim() : '';

      if (!userMessage) {
        res.status(400).json({ error: 'اكتب سؤالك أولاً.' });
        return;
      }

      const historyText = (body.messages ?? [])
        .slice(-8)
        .map((m) => `${m.role === 'user' ? 'الطالب' : 'المساعد'}: ${m.text}`)
        .join('\n');

      const prompt = [
        transcript
          ? `مرجع المحاضرة:\n${transcript.slice(0, 120_000)}`
          : 'ملاحظة: لم يُرفع نص محاضرة بعد؛ أجب بشكل تعليمي واضح ومبسط.',
        historyText ? `سياق المحادثة السابقة:\n${historyText}` : '',
        `سؤال الطالب الحالي:\n${userMessage}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const result = await runWithKeyRotation(async (ai) => {
        const interaction = await ai.interactions.create({
          model: MODEL_NAME,
          input: prompt,
          system_instruction:
            'أنت معلّم خصوصي هادئ وواضح بأسلوب Claude و NotebookLM. اشرح الأفكار المعقدة بأمثلة بسيطة ومنظمة، واربط إجابتك بمحتوى المحاضرة كلما كان متوفراً، ونبّه بوضوح إذا لم ترد المعلومة في المحاضرة.',
          store: false,
        });
        return interaction.output_text ?? '';
      });

      res.json({
        reply: result.value.trim(),
        keySlotUsed: result.keySlot,
        poolSize: result.poolSize,
      });
    } catch (err) {
      sendApiError(res, err);
    }
  });

  // Dev: attach Vite middlewares | Prod: serve built dist/
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    const pool = loadApiKeyPool();
    console.log(
      `UNS server running on http://0.0.0.0:${PORT} (Gemini ${MODEL_NAME}, keys: ${pool.length})`
    );
  });
}

void createServerApp();
