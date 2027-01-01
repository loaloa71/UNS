export interface ReelVerse {
  number: number;
  text: string;
  durationSec: number;
}

export interface QuranReelItem {
  id: string;
  reciterName: string;
  reciterInitials: string;
  riwayaLabel: string;
  surahNumber: number;
  surahName: string;
  ayahRangeLabel: string;
  atmosphereLabel: string;
  backgroundImage: string;
  everyAyahFolder?: string;
  likesBase: number;
  verses: ReelVerse[];
}

const BG_MISTY_DAWN = '/src/assets/images/reel_misty_dawn_1798644484395.jpg';
const BG_CALM_LAKE = '/src/assets/images/reel_calm_sky_lake_1798644485481.jpg';
const BG_QUIET_DUNES = '/src/assets/images/reel_quiet_dunes_1798644485133.jpg';

export const QURAN_REELS: QuranReelItem[] = [
  {
    id: 'reel-salman-duha',
    reciterName: 'الشيخ سلمان بن عبيد المطيري',
    reciterInitials: 'سم',
    riwayaLabel: 'حفص عن عاصم · تلاوة خاشعة',
    surahNumber: 93,
    surahName: 'سورة الضحى',
    ayahRangeLabel: 'الآيات ١ – ٥',
    atmosphereLabel: 'فجر هادئ في الوادي',
    backgroundImage: BG_MISTY_DAWN,
    likesBase: 1420,
    verses: [
      { number: 1, text: 'وَالضُّحَىٰ', durationSec: 3.5 },
      { number: 2, text: 'وَاللَّيْلِ إِذَا سَجَىٰ', durationSec: 4 },
      { number: 3, text: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ', durationSec: 5 },
      {
        number: 4,
        text: 'وَلَلْآخِرَةُ خَيْرٌ لَّكَ مِنَ الْأُولَىٰ',
        durationSec: 5.5,
      },
      {
        number: 5,
        text: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
        durationSec: 5.5,
      },
    ],
  },
  {
    id: 'reel-minshawi-sharh',
    reciterName: 'الشيخ محمد صديق المنشاوي',
    reciterInitials: 'مم',
    riwayaLabel: 'حفص عن عاصم · مرتّل خاشع',
    surahNumber: 94,
    surahName: 'سورة الشرح',
    ayahRangeLabel: 'الآيات ١ – ٨',
    atmosphereLabel: 'بحيرة ساكنة تحت الهلال',
    backgroundImage: BG_CALM_LAKE,
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
    likesBase: 2890,
    verses: [
      { number: 1, text: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ', durationSec: 4 },
      { number: 2, text: 'وَوَضَعْنَا عَنكَ وِزْرَكَ', durationSec: 4 },
      { number: 3, text: 'الَّذِي أَنقَضَ ظَهْرَكَ', durationSec: 4 },
      { number: 4, text: 'وَرَفَعْنَا لَكَ ذِكْرَكَ', durationSec: 4 },
      { number: 5, text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', durationSec: 4.5 },
      { number: 6, text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', durationSec: 4.5 },
      { number: 7, text: 'فَإِذَا فَرَغْتَ فَانصَبْ', durationSec: 4 },
      { number: 8, text: 'وَإِلَىٰ رَبِّكَ فَارْغَب', durationSec: 4.5 },
    ],
  },
  {
    id: 'reel-yasser-fajr',
    reciterName: 'الشيخ ياسر الدوسري',
    reciterInitials: 'يد',
    riwayaLabel: 'حفص عن عاصم · تلاوة مؤثرة',
    surahNumber: 89,
    surahName: 'سورة الفجر',
    ayahRangeLabel: 'الآيات ٢٧ – ٣٠',
    atmosphereLabel: 'كثبان الصحراء عند الغسق',
    backgroundImage: BG_QUIET_DUNES,
    everyAyahFolder: 'Yasser_Ad-Dussary_128kbps',
    likesBase: 2140,
    verses: [
      {
        number: 27,
        text: 'يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ',
        durationSec: 5,
      },
      {
        number: 28,
        text: 'ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً',
        durationSec: 5.5,
      },
      { number: 29, text: 'فَادْخُلِي فِي عِبَادِي', durationSec: 4 },
      { number: 30, text: 'وَادْخُلِي جَنَّتِي', durationSec: 4.5 },
    ],
  },
  {
    id: 'reel-maher-baqarah',
    reciterName: 'الشيخ ماهر المعيقلي',
    reciterInitials: 'مع',
    riwayaLabel: 'حفص عن عاصم · الحرم المكي',
    surahNumber: 2,
    surahName: 'سورة البقرة',
    ayahRangeLabel: 'الآية ١٨٦',
    atmosphereLabel: 'خيوط الشمس بين الضباب',
    backgroundImage: BG_MISTY_DAWN,
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
    likesBase: 3260,
    verses: [
      {
        number: 186,
        text: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ ۖ فَلْيَسْتَجِيبُوا لِي وَلْيُؤْمِنُوا بِي لَعَلَّهُمْ يَرْشُدُونَ',
        durationSec: 12,
      },
    ],
  },
  {
    id: 'reel-afasy-baqarah',
    reciterName: 'الشيخ مشاري راشد العفاسي',
    reciterInitials: 'مع',
    riwayaLabel: 'حفص عن عاصم · مرتّل ندي',
    surahNumber: 2,
    surahName: 'سورة البقرة',
    ayahRangeLabel: 'الآيات ١٥٢ – ١٥٣',
    atmosphereLabel: 'سكون الجبال والماء',
    backgroundImage: BG_CALM_LAKE,
    everyAyahFolder: 'Alafasy_128kbps',
    likesBase: 1980,
    verses: [
      {
        number: 152,
        text: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
        durationSec: 6.5,
      },
      {
        number: 153,
        text: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
        durationSec: 9,
      },
    ],
  },
];

export function buildReelVerseAudioUrl(
  reel: QuranReelItem,
  ayahNumber: number
): string | null {
  if (!reel.everyAyahFolder) return null;
  const surahPad = String(reel.surahNumber).padStart(3, '0');
  const ayahPad = String(ayahNumber).padStart(3, '0');
  return `https://everyayah.com/data/${reel.everyAyahFolder}/${surahPad}${ayahPad}.mp3`;
}
