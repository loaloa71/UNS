export interface MuezzinVoice {
  id: string;
  name: string;
  location: string;
  toneNote: string;
  rawSoundFile: string;
  audioUrl?: string; // Verified direct MP3 link
  previewFreqs: number[];
}

export const MUEZZIN_VOICES: MuezzinVoice[] = [
  {
    id: 'ali-mulla',
    name: 'علي أحمد ملا',
    location: 'أذان الحرم المكي',
    toneNote: 'مقام حجازي مهيب',
    rawSoundFile: 'adhan_ali_mulla.mp3',
    audioUrl: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
    previewFreqs: [293.66, 329.63, 392.0, 369.99, 293.66],
  },
  {
    id: 'madinah',
    name: 'أذان المسجد النبوي',
    location: 'المدينة المنورة',
    toneNote: 'نبرة هادئة خاشعة',
    rawSoundFile: 'adhan_madinah.mp3',
    audioUrl: 'https://www.islamcan.com/audio/adhan/azan3.mp3',
    previewFreqs: [261.63, 293.66, 329.63, 392.0, 329.63],
  },
  {
    id: 'afasy-adhan',
    name: 'مشاري راشد العفاسي',
    location: 'الكويت',
    toneNote: 'صوت عذب ونقي',
    rawSoundFile: 'adhan_afasy.mp3',
    audioUrl: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
    previewFreqs: [311.13, 349.23, 392.0, 466.16, 392.0],
  },
  {
    id: 'nasir-qatami',
    name: 'ناصر القطامي',
    location: 'السعودية',
    toneNote: 'خشوع وتلاوة عذبة',
    rawSoundFile: 'adhan_qatami.mp3',
    audioUrl: 'https://www.islamcan.com/audio/adhan/azan15.mp3',
    previewFreqs: [293.66, 349.23, 440.0, 392.0, 293.66],
  },
  {
    id: 'mohamed-رفعت',
    name: 'محمد رفعت',
    location: 'أذان مصر التاريخي',
    toneNote: 'فريد وعريق',
    rawSoundFile: 'adhan_rifaat.mp3',
    audioUrl: 'https://www.islamcan.com/audio/adhan/azan12.mp3',
    previewFreqs: [220.0, 246.94, 293.66, 329.63, 220.0],
  },
  {
    id: 'abdulbasit-adhan',
    name: 'عبد الباسط عبد الصمد',
    location: 'مصر',
    toneNote: 'أداء كلاسيكي مؤثر',
    rawSoundFile: 'adhan_abdulbasit.mp3',
    audioUrl: 'https://www.islamcan.com/audio/adhan/azan10.mp3',
    previewFreqs: [246.94, 293.66, 329.63, 369.99, 293.66],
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
    callbacks.onError?.('تعذر تشغيل الصوت المباشر. يرجى التحقق من الاتصال بالإنترنت.');
  };

  void audio.play().catch(() => {
    stopMuezzinAudioStream();
    callbacks.onError?.('تعذر تشغيل الصوت المباشر. قد يكون المتصفح حظر التشغيل التلقائي.');
  });
}
