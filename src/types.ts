export type TabId = 'home' | 'adhkar' | 'quran' | 'audio' | 'library' | 'students';

export type AppLanguage = 'ar' | 'en' | 'fr' | 'ur';

export type DstMode = 'auto' | 'summer' | 'winter';

export interface CalculationMethodOption {
  id: string;
  labelAr: string;
  labelEn: string;
  labelFr: string;
  labelUr: string;
}

export interface TextTranslation {
  transliteration: string;
  translation: string;
}

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTimeItem {
  key: PrayerKey;
  label: string;
  time24: string; // "HH:MM"
}

export interface CitySchedule {
  id: string;
  name: string;
  country: string;
  prayers: PrayerTimeItem[];
}

export interface WirdItem {
  id: string;
  title: string;
  subtitle?: string;
  completed: number;
  target: number;
  unit: string;
  targetStep: number; // amount added when pressing (+) to raise target
  completeStep: number; // amount added when tapping to record completion
}

export interface TasbihPhrase {
  id: string;
  text: string;
  translation: string;
  defaultTarget: number;
}

export interface AdhkarEntry {
  id: string;
  category: 'morning' | 'evening' | 'after_prayer';
  text: string;
  reward: string;
  target: number;
}

export interface QuranVerse {
  number: number;
  text: string;
  tafsir: string;
}

export interface SurahItem {
  id: string;
  number: number;
  name: string;
  revelationType: string;
  versesCountLabel: string;
  intro: string;
  verses: QuranVerse[];
}

export type HadithGrade = 'sahih' | 'hasan' | 'daif';

export interface HadithItem {
  id: string;
  category: 'manners' | 'dhikr' | 'virtues' | 'serenity';
  title: string;
  text: string;
  narrator: string;
  source: string;
  isnad: string;
  grade: HadithGrade;
  gradeLabel: 'صحيح' | 'حسن' | 'ضعيف';
  scholar: string;
  reflection: string;
}

export interface ReciterItem {
  id: string;
  name: string;
  style: string;
  origin: string;
  initials: string;
  audioSlug: string;
  riwayaId: string;
  riwayaLabel: string;
  recitationType: 'murattal' | 'mujawwad';
  serverUrl?: string;
  availableSurahNumbers?: number[];
  surahsTotal?: number;
  isFromApi?: boolean;
}

export interface RiwayaOption {
  id: string;
  label: string;
  shortLabel: string;
  qiraaGroup: string;
}

export interface HappinessMessage {
  id: string;
  kind: 'آية قرآنية' | 'حديث نبوي' | 'رسالة تفاؤل';
  text: string;
  source: string;
  note: string;
}

export interface MotivationalNotification {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  actionLabel?: string;
  targetTab?: TabId;
}

export interface AudioSurahItem {
  number: number;
  name: string;
  revelationType: string;
  versesCount: number;
  durationSec: number;
}

export interface PodcastEpisode {
  id: string;
  show: string;
  title: string;
  description: string;
  durationSec: number;
  durationLabel: string;
  thumbnail: string;
  host: string;
}

export interface ActiveAudioTrack {
  id: string;
  kind: 'quran' | 'podcast';
  title: string;
  subtitle: string;
  durationSec: number;
  thumbnail?: string;
  audioUrl?: string;
}
