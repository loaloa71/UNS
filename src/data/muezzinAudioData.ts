export interface MuezzinVoice {
  id: string;
  name: string;
  location: string;
  toneNote: string;
  rawSoundFile: string;
  audioUrl: string; // Primary direct verified MP3 URL
  searchKeyword: string; // Keyword for smart Archive auto-resolver fallback
  previewFreqs: number[];
}

const CACHE_KEY_PREFIX = 'uns_resolved_adhan_url_v1_';

export function getCachedOrPrimaryAudioUrl(voice: MuezzinVoice): string {
  try {
    const cached = window.localStorage.getItem(`${CACHE_KEY_PREFIX}${voice.id}`);
    if (cached && /^https?:\/\//i.test(cached)) {
      return cached;
    }
  } catch {
    // ignore
  }
  return voice.audioUrl;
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
    const json = (await res.json()) as { response?: { docs?: Array<{ identifier?: string }> } };
    const docs = json.response?.docs ?? [];
    for (const doc of docs) {
      if (!doc.identifier) continue;
      const metaRes = await fetch(
        `https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`,
        { signal: AbortSignal.timeout(6_000) }
      );
      if (!metaRes.ok) continue;
      const metaJson = (await metaRes.json()) as { files?: Array<{ name?: string; format?: string; size?: string | number }> };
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
    audioUrl: 'https://archive.org/download/MakkahAzan/12th%20Nov%2009%20Isha%20Azan%20by%20Sheikh%20Ali%20Ahmed%20Mullah.mp3',
    searchKeyword: 'Ali Ahmed Mullah Makkah',
    previewFreqs: [293.66, 329.63, 392.0, 369.99, 293.66],
  },
  {
    id: 'madinah-bukhari',
    name: 'أذان المسجد النبوي (عصام بخاري)',
    location: 'المدينة المنورة',
    toneNote: 'نبرة هادئة خاشعة',
    rawSoundFile: 'adhan_madinah.mp3',
    audioUrl: 'https://archive.org/download/MakkahAzan/14th%20Nov%2009%20Madinah%20Fajr%20Azan.mp3',
    searchKeyword: 'Madinah Azan Bukhari',
    previewFreqs: [261.63, 293.66, 329.63, 392.0, 329.63],
  },
  {
    id: 'afasy-adhan',
    name: 'مشاري راشد العفاسي',
    location: 'الكويت',
    toneNote: 'صوت عذب ونقي',
    rawSoundFile: 'adhan_afasy.mp3',
    audioUrl: 'https://archive.org/download/adhan.notifications/Mishary_Rashid_al_Afasy_Fajr_Adhan.mp3',
    searchKeyword: 'Mishary Rashid al Afasy Adhan',
    previewFreqs: [311.13, 349.23, 392.0, 466.16, 392.0],
  },
  {
    id: 'nasir-qatami',
    name: 'ناصر القطامي',
    location: 'السعودية',
    toneNote: 'خشوع وتلاوة عذبة',
    rawSoundFile: 'adhan_qatami.mp3',
    audioUrl: 'https://archive.org/download/adhan.notifications/Nasser_al_Qatami_Adhan.mp3',
    searchKeyword: 'Nasser al Qatami Adhan',
    previewFreqs: [293.66, 349.23, 440.0, 392.0, 293.66],
  },
  {
    id: 'mohamed-rifaat',
    name: 'محمد رفعت',
    location: 'أذان مصر التاريخي',
    toneNote: 'فريد وعريق',
    rawSoundFile: 'adhan_rifaat.mp3',
    audioUrl: 'https://archive.org/download/Adhan_Mohamed_Refaat/Adhan_Mohamed_Refaat.mp3',
    searchKeyword: 'Mohamed Refaat Adhan',
    previewFreqs: [220.0, 246.94, 293.66, 329.63, 220.0],
  },
  {
    id: 'abdulbasit-adhan',
    name: 'عبد الباسط عبد الصمد',
    location: 'مصر',
    toneNote: 'أداء كلاسيكي مؤثر',
    rawSoundFile: 'adhan_abdulbasit.mp3',
    audioUrl: 'https://archive.org/download/Adhan_Abdulbasit/Adhan_Abdulbasit.mp3',
    searchKeyword: 'Abdulbasit Adhan',
    previewFreqs: [246.94, 293.66, 329.63, 369.99, 293.66],
  },
  {
    id: 'sayed-naqshbandi',
    name: 'سيد النقشبندي',
    location: 'مصر',
    toneNote: 'مقامات روحانية أصيلة',
    rawSoundFile: 'adhan_naqshbandi.mp3',
    audioUrl: 'https://archive.org/download/Adhan_Naqshbandi/Adhan_Naqshbandi.mp3',
    searchKeyword: 'Naqshbandi Adhan',
    previewFreqs: [196.0, 220.0, 261.63, 293.66, 196.0],
  },
  {
    id: 'mahmoud-husary',
    name: 'محمود خليل الحصري',
    location: 'مصر',
    toneNote: 'تجويد وإتقان رصين',
    rawSoundFile: 'adhan_husary.mp3',
    audioUrl: 'https://archive.org/download/Adhan_Al_Husary/Adhan_Al_Husary.mp3',
    searchKeyword: 'Al Husary Adhan',
    previewFreqs: [261.63, 293.66, 349.23, 329.63, 261.63],
  },
  {
    id: 'farouk-hadrawi',
    name: 'فاروق حضراوي',
    location: 'الحرم المكي',
    toneNote: 'أداء حجازي أصيل',
    rawSoundFile: 'adhan_hadrawi.mp3',
    audioUrl: 'https://archive.org/download/MakkahAzan/13th%20Nov%2009%20Friday%20Azan.mp3',
    searchKeyword: 'Farouk Hadrawi Makkah Azan',
    previewFreqs: [293.66, 369.99, 440.0, 392.0, 293.66],
  },
  {
    id: 'yasser-dosari',
    name: 'ياسر الدوسري',
    location: 'الحرم المكي',
    toneNote: 'نبرة مؤثرة وقوية',
    rawSoundFile: 'adhan_dosari.mp3',
    audioUrl: 'https://archive.org/download/adhan.notifications/Yasser_al_Dosari_Adhan.mp3',
    searchKeyword: 'Yasser al Dosari Adhan',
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
    previewFreqs: [261.63, 293.66, 329.63, 349.23, 261.63],
  },
  {
    id: 'mansour-zahrani',
    name: 'منصور الزهراني',
    location: 'السعودية',
    toneNote: 'صوت شجي وهادئ',
    rawSoundFile: 'adhan_zahrani.mp3',
    audioUrl: 'https://archive.org/download/adhan.notifications/Mansoor_az_Zahrani_Adhan.mp3',
    searchKeyword: 'Mansoor az Zahrani Adhan',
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
    previewFreqs: [220.0, 261.63, 329.63, 392.0, 220.0],
  },
];

let activeAudioStream: HTMLAudioElement | null = null;
let activeAudioStreamId: string | null = null;

export function stopMuezzinAudioStream(): void {
  if (activeAudioStream) {
    try {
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
  voice: MuezzinVoice,
  callbacks: {
    onPlaying?: () => void;
    onEnded?: () => void;
    onError?: (errMsg: string) => void;
  }
): Promise<void> {
  if (activeAudioStreamId === voice.id && activeAudioStream) {
    stopMuezzinAudioStream();
    callbacks.onEnded?.();
    return;
  }

  stopMuezzinAudioStream();
  activeAudioStreamId = voice.id;

  let streamUrl = getCachedOrPrimaryAudioUrl(voice);

  const attemptPlay = (urlToPlay: string) => {
    // Fresh Audio element WITHOUT crossOrigin for seamless Android WebView playback
    const audio = new Audio(urlToPlay);
    audio.preload = 'auto';
    activeAudioStream = audio;

    audio.onplaying = () => {
      callbacks.onPlaying?.();
    };

    audio.onended = () => {
      stopMuezzinAudioStream();
      callbacks.onEnded?.();
    };

    audio.onerror = async () => {
      // Smart Archive.org Auto-Resolver fallback on direct URL error
      if (urlToPlay !== voice.audioUrl) {
        stopMuezzinAudioStream();
        callbacks.onError?.('تعذر تشغيل الصوت. تحقق من اتصال الإنترنت.');
        return;
      }

      try {
        const resolved = await autoResolveArchiveMp3(voice.searchKeyword);
        if (resolved && resolved !== urlToPlay) {
          cacheWorkingAudioUrl(voice.id, resolved);
          stopMuezzinAudioStream();
          attemptPlay(resolved);
          return;
        }
      } catch {
        // ignore
      }

      stopMuezzinAudioStream();
      callbacks.onError?.('تعذر تشغيل التسجيل الصوتي. تحقق من اتصال الإنترنت.');
    };

    try {
      audio.load();
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(async () => {
          if (urlToPlay === voice.audioUrl) {
            try {
              const resolved = await autoResolveArchiveMp3(voice.searchKeyword);
              if (resolved) {
                cacheWorkingAudioUrl(voice.id, resolved);
                stopMuezzinAudioStream();
                attemptPlay(resolved);
                return;
              }
            } catch {
              // ignore
            }
          }
          stopMuezzinAudioStream();
          callbacks.onError?.('تعذر تشغيل الصوت. قد يكون المتصفح حظر التشغيل التلقائي.');
        });
      }
    } catch {
      stopMuezzinAudioStream();
      callbacks.onError?.('تعذر بدء تشغيل الملف الصوتي.');
    }
  };

  attemptPlay(streamUrl);
}
