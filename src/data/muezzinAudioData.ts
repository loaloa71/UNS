export interface MuezzinVoice {
  id: string;
  name: string;
  location: string;
  toneNote: string;
  rawSoundFile: string;
  audioUrl?: string; // Direct CDN MP3
  previewFreqs: number[];
}

export const MUEZZIN_VOICES: MuezzinVoice[] = [
  {
    id: 'ali-mulla',
    name: 'علي أحمد ملا',
    location: 'أذان الحرم المكي',
    toneNote: 'مقام حجازي مهيب',
    rawSoundFile: 'adhan_ali_mulla.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
    previewFreqs: [293.66, 329.63, 392.0, 369.99, 293.66],
  },
  {
    id: 'madinah-bukhari',
    name: 'أذان المسجد النبوي (عصام بخاري)',
    location: 'المدينة المنورة',
    toneNote: 'نبرة هادئة خاشعة',
    rawSoundFile: 'adhan_madinah.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
    previewFreqs: [261.63, 293.66, 329.63, 392.0, 329.63],
  },
  {
    id: 'afasy-adhan',
    name: 'مشاري راشد العفاسي',
    location: 'الكويت',
    toneNote: 'صوت عذب ونقي',
    rawSoundFile: 'adhan_afasy.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a9.mp3',
    previewFreqs: [311.13, 349.23, 392.0, 466.16, 392.0],
  },
  {
    id: 'nasir-qatami',
    name: 'ناصر القطامي',
    location: 'السعودية',
    toneNote: 'خشوع وتلاوة عذبة',
    rawSoundFile: 'adhan_qatami.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
    previewFreqs: [293.66, 349.23, 440.0, 392.0, 293.66],
  },
  {
    id: 'mohamed-rifaat',
    name: 'محمد رفعت',
    location: 'أذان مصر التاريخي',
    toneNote: 'فريد وعريق',
    rawSoundFile: 'adhan_rifaat.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a7.mp3',
    previewFreqs: [220.0, 246.94, 293.66, 329.63, 220.0],
  },
  {
    id: 'abdulbasit-adhan',
    name: 'عبد الباسط عبد الصمد',
    location: 'مصر',
    toneNote: 'أداء كلاسيكي مؤثر',
    rawSoundFile: 'adhan_abdulbasit.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a3.mp3',
    previewFreqs: [246.94, 293.66, 329.63, 369.99, 293.66],
  },
  {
    id: 'sayed-naqshbandi',
    name: 'سيد النقشبندي',
    location: 'مصر',
    toneNote: 'مقامات روحانية أصيلة',
    rawSoundFile: 'adhan_naqshbandi.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a8.mp3',
    previewFreqs: [196.0, 220.0, 261.63, 293.66, 196.0],
  },
  {
    id: 'mahmoud-husary',
    name: 'محمود خليل الحصري',
    location: 'مصر',
    toneNote: 'تجويد وإتقان رصين',
    rawSoundFile: 'adhan_husary.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a11.mp3',
    previewFreqs: [261.63, 293.66, 349.23, 329.63, 261.63],
  },
  {
    id: 'farouk-hadrawi',
    name: 'فاروق حضراوي',
    location: 'الحرم المكي',
    toneNote: 'أداء حجازي أصيل',
    rawSoundFile: 'adhan_hadrawi.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a6.mp3',
    previewFreqs: [293.66, 369.99, 440.0, 392.0, 293.66],
  },
  {
    id: 'yasser-dosari',
    name: 'ياسر الدوسري',
    location: 'الحرم المكي',
    toneNote: 'نبرة مؤثرة وقوية',
    rawSoundFile: 'adhan_dosari.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a5.mp3',
    previewFreqs: [220.0, 293.66, 329.63, 392.0, 329.63],
  },
  {
    id: 'aqsa-adhan',
    name: 'أذان المسجد الأقصى',
    location: 'القدس الشريف',
    toneNote: 'نداء روحاني مميز',
    rawSoundFile: 'adhan_aqsa.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a10.mp3',
    previewFreqs: [261.63, 329.63, 392.0, 440.0, 392.0],
  },
  {
    id: 'umayyad-damascus',
    name: 'أذان الجامع الأموي',
    location: 'دمشق (الشام)',
    toneNote: 'مقام حجازي شامي',
    rawSoundFile: 'adhan_damascus.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a12.mp3',
    previewFreqs: [293.66, 329.63, 369.99, 392.0, 293.66],
  },
  {
    id: 'istanbul-sabah',
    name: 'أذان إسطنبول (تركيا)',
    location: 'الأسلوب العثماني',
    toneNote: 'مقام الصبا',
    rawSoundFile: 'adhan_istanbul.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a13.mp3',
    previewFreqs: [220.0, 233.08, 261.63, 293.66, 220.0],
  },
  {
    id: 'maghreb-maliki',
    name: 'أذان المغرب (المالكي)',
    location: 'المغرب العربي',
    toneNote: 'نبرة هادئة مميزة',
    rawSoundFile: 'adhan_maghreb.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a14.mp3',
    previewFreqs: [261.63, 293.66, 329.63, 349.23, 261.63],
  },
  {
    id: 'mansour-zahrani',
    name: 'منصور الزهراني',
    location: 'السعودية',
    toneNote: 'صوت شجي وهادئ',
    rawSoundFile: 'adhan_zahrani.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a15.mp3',
    previewFreqs: [293.66, 329.63, 392.0, 329.63, 293.66],
  },
  {
    id: 'fajr-special',
    name: 'أذان الفجر (الصلاة خير من النوم)',
    location: 'أذان فجر خاشع',
    toneNote: 'صلاة الفجر المباركة',
    rawSoundFile: 'adhan_fajr.mp3',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a16.mp3',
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

export function playMuezzinAudioStream(
  voice: MuezzinVoice,
  callbacks: {
    onPlaying?: () => void;
    onEnded?: () => void;
    onError?: (errMsg: string) => void;
  }
): void {
  if (activeAudioStreamId === voice.id && activeAudioStream) {
    stopMuezzinAudioStream();
    callbacks.onEnded?.();
    return;
  }

  stopMuezzinAudioStream();
  activeAudioStreamId = voice.id;

  const streamUrl = voice.audioUrl;
  if (!streamUrl) {
    callbacks.onError?.('رابط الصوت غير متوفر لهذا المؤذن.');
    return;
  }

  // Create fresh Audio element WITHOUT crossOrigin="anonymous" for smooth Android WebView playback
  const audio = new Audio(streamUrl);
  audio.preload = 'auto';
  activeAudioStream = audio;

  audio.onplaying = () => {
    callbacks.onPlaying?.();
  };

  audio.onended = () => {
    stopMuezzinAudioStream();
    callbacks.onEnded?.();
  };

  audio.onerror = () => {
    stopMuezzinAudioStream();
    callbacks.onError?.('تعذر تشغيل الصوت. تحقق من اتصال الإنترنت أو إعدادات الجهاز.');
  };

  try {
    audio.load();
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        stopMuezzinAudioStream();
        callbacks.onError?.('تعذر تشغيل الصوت. قد يكون المتصفح حظر التشغيل التلقائي.');
      });
    }
  } catch {
    stopMuezzinAudioStream();
    callbacks.onError?.('تعذر بدء تشغيل الملف الصوتي.');
  }
}
