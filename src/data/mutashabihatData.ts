export interface MutashabihatVerseRef {
  surahName: string;
  ayahNumber: number;
  text: string;
  /** 0-based word indices (split by whitespace) that differ between similar verses */
  diffWordIndices: number[];
}

export interface MutashabihatGroup {
  id: string;
  title: string;
  primarySurah: string;
  /** Links to QURAN_SURAHS items using "${surahId}:${verseNumber}" for in-Mushaf popup */
  surahIdLinks?: string[];
  tip: string;
  verses: MutashabihatVerseRef[];
}

export const MUTASHABIHAT_GROUPS: MutashabihatGroup[] = [
  {
    id: 'mut-fatihah-hamd',
    title: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    primarySurah: 'سورة الفاتحة',
    surahIdLinks: ['fatihah:2'],
    tip: 'في الفاتحة بدأت باللام والألف «الْحَمْدُ» بلا حرف سابق، وفي الصافات بالواو «وَالْحَمْدُ»، وفي يونس بـ «أَنِ»، وفي الزمر بـ «وَقِيلَ».',
    verses: [
      {
        surahName: 'الفاتحة',
        ayahNumber: 2,
        text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
        diffWordIndices: [0],
      },
      {
        surahName: 'يونس',
        ayahNumber: 10,
        text: 'وَآخِرُ دَعْوَاهُمْ أَنِ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
        diffWordIndices: [0, 1, 2],
      },
      {
        surahName: 'الصافات',
        ayahNumber: 182,
        text: 'وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
        diffWordIndices: [0],
      },
      {
        surahName: 'الزمر',
        ayahNumber: 75,
        text: 'وَقِيلَ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
        diffWordIndices: [0],
      },
    ],
  },
  {
    id: 'mut-fatihah-sirat',
    title: 'الصِّرَاطَ الْمُسْتَقِيمَ',
    primarySurah: 'سورة الفاتحة',
    surahIdLinks: ['fatihah:6'],
    tip: 'جاءت معرّفة بـ (أل) في الفاتحة «الصِّرَاطَ الْمُسْتَقِيمَ» لأنها طلب هداية لعهدٍ ثابت، ونكرة في الأنعام والشورى «صِرَاطٍ مُّسْتَقِيمٍ» في سياق الوصف.',
    verses: [
      {
        surahName: 'الفاتحة',
        ayahNumber: 6,
        text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
        diffWordIndices: [0, 1, 2],
      },
      {
        surahName: 'الأنعام',
        ayahNumber: 161,
        text: 'قُلْ إِنَّنِي هَدَانِي رَبِّي إِلَىٰ صِرَاطٍ مُّسْتَقِيمٍ',
        diffWordIndices: [2, 4, 5, 6],
      },
      {
        surahName: 'الشورى',
        ayahNumber: 52,
        text: 'وَإِنَّكَ لَتَهْدِي إِلَىٰ صِرَاطٍ مُّسْتَقِيمٍ',
        diffWordIndices: [1, 2, 3, 4],
      },
      {
        surahName: 'يس',
        ayahNumber: 61,
        text: 'وَأَنِ اعْبُدُونِي هَٰذَا صِرَاطٌ مُّسْتَقِيمٌ',
        diffWordIndices: [2, 3, 4],
      },
    ],
  },
  {
    id: 'mut-baqarah-nisa-taqwa',
    title: 'وَاتَّقُوا يَوْمًا لَّا تَجْزِي نَفْسٌ',
    primarySurah: 'سورة البقرة',
    tip: 'اضبطها بقاعدة «شين البقرة الأولى، وعين الثانية»: في آية 48 بدأت بالشفاعة «شَفَاعَةٌ»، وفي آية 123 بدأت بالعدل «عَدْلٌ».',
    verses: [
      {
        surahName: 'البقرة',
        ayahNumber: 48,
        text: 'وَاتَّقُوا يَوْمًا لَّا تَجْزِي نَفْسٌ عَن نَّفْسٍ شَيْئًا وَلَا يُقْبَلُ مِنْهَا شَفَاعَةٌ',
        diffWordIndices: [10],
      },
      {
        surahName: 'البقرة',
        ayahNumber: 123,
        text: 'وَاتَّقُوا يَوْمًا لَّا تَجْزِي نَفْسٌ عَن نَّفْسٍ شَيْئًا وَلَا يُقْبَلُ مِنْهَا عَدْلٌ',
        diffWordIndices: [10],
      },
    ],
  },
  {
    id: 'mut-baqarah-iblis',
    title: 'فَسَجَدُوا إِلَّا إِبْلِيسَ',
    primarySurah: 'سورة البقرة',
    tip: 'في البقرة «أَبَىٰ وَاسْتَكْبَرَ»، وفي الإسراء حوار «قَالَ أَأَسْجُدُ»، وفي الكهف بيان أصله «كَانَ مِنَ الْجِنِّ».',
    verses: [
      {
        surahName: 'البقرة',
        ayahNumber: 34,
        text: 'فَسَجَدُوا إِلَّا إِبْلِيسَ أَبَىٰ وَاسْتَكْبَرَ',
        diffWordIndices: [3, 4],
      },
      {
        surahName: 'الإسراء',
        ayahNumber: 61,
        text: 'فَسَجَدُوا إِلَّا إِبْلِيسَ قَالَ أَأَسْجُدُ لِمَنْ خَلَقْتَ طِينًا',
        diffWordIndices: [3, 4, 5, 6, 7],
      },
      {
        surahName: 'الكهف',
        ayahNumber: 50,
        text: 'فَسَجَدُوا إِلَّا إِبْلِيسَ كَانَ مِنَ الْجِنِّ فَفَسَقَ عَنْ أَمْرِ رَبِّهِ',
        diffWordIndices: [3, 4, 5, 6, 7, 8, 9],
      },
    ],
  },
  {
    id: 'mut-ayat-kursi',
    title: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
    primarySurah: 'آية الكرسي',
    surahIdLinks: ['ayat-kursi:255'],
    tip: 'يتطابق مفتتح آية الكرسي مع الآية 2 من آل عمران حرفاً بحرف؛ وفي طه جاء الاسم مكسوراً مجروراً باللام «لِلْحَيِّ الْقَيُّومِ».',
    verses: [
      {
        surahName: 'البقرة (آية الكرسي)',
        ayahNumber: 255,
        text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
        diffWordIndices: [7, 8, 9, 10, 11],
      },
      {
        surahName: 'آل عمران',
        ayahNumber: 2,
        text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
        diffWordIndices: [],
      },
      {
        surahName: 'طه',
        ayahNumber: 111,
        text: 'وَعَنَتِ الْوُجُوهُ لِلْحَيِّ الْقَيُّومِ',
        diffWordIndices: [0, 1, 2, 3],
      },
    ],
  },
  {
    id: 'mut-baqarah-musa',
    title: 'وَلَقَدْ آتَيْنَا مُوسَى الْكِتَابَ',
    primarySurah: 'سورة البقرة',
    tip: 'في البقرة مع الرسل «وَقَفَّيْنَا مِن بَعْدِهِ بِالرُّسُلِ»، وفي السجدة تثبيت للنبي «فَلَا تَكُن فِي مِرْيَةٍ»، وفي فصلت الخلاف «فَاخْتُلِفَ فِيهِ».',
    verses: [
      {
        surahName: 'البقرة',
        ayahNumber: 87,
        text: 'وَلَقَدْ آتَيْنَا مُوسَى الْكِتَابَ وَقَفَّيْنَا مِن بَعْدِهِ بِالرُّسُلِ',
        diffWordIndices: [4, 5, 6, 7],
      },
      {
        surahName: 'السجدة',
        ayahNumber: 23,
        text: 'وَلَقَدْ آتَيْنَا مُوسَى الْكِتَابَ فَلَا تَكُن فِي مِرْيَةٍ مِّن لِّقَائِهِ',
        diffWordIndices: [4, 5, 6, 7, 8, 9],
      },
      {
        surahName: 'فصلت',
        ayahNumber: 45,
        text: 'وَلَقَدْ آتَيْنَا مُوسَى الْكِتَابَ فَاخْتُلِفَ فِيهِ',
        diffWordIndices: [4, 5],
      },
    ],
  },
  {
    id: 'mut-baqarah-tawbah-jannat',
    title: 'جَنَّاتٍ تَجْرِي مِن تَحْتِهَا الْأَنْهَارُ',
    primarySurah: 'سورة التوبة',
    tip: 'في عموم القرآن جاءت بـ «مِن تَحْتِهَا»، وفي موضع واحد فقط في التوبة (آية 100) سقطت «مِن» فجاءت «تَحْتَهَا الْأَنْهَارُ».',
    verses: [
      {
        surahName: 'البقرة',
        ayahNumber: 25,
        text: 'جَنَّاتٍ تَجْرِي مِن تَحْتِهَا الْأَنْهَارُ',
        diffWordIndices: [2, 3],
      },
      {
        surahName: 'التوبة',
        ayahNumber: 100,
        text: 'جَنَّاتٍ تَجْرِي تَحْتَهَا الْأَنْهَارُ خَالِدِينَ فِيهَا أَبَدًا',
        diffWordIndices: [2, 4, 5, 6],
      },
    ],
  },
  {
    id: 'mut-ihtada',
    title: 'مَنِ اهْتَدَىٰ فَإِنَّمَا يَهْتَدِي لِنَفْسِهِ',
    primarySurah: 'سورة الإسراء',
    tip: 'في الإسراء «مَّنِ» بلا فاء، وفي يونس والنمل «فَمَنِ» بالفاء؛ وفي الزمر اختُصرت إلى «فَلِنَفْسِهِ» مباشرة.',
    verses: [
      {
        surahName: 'الإسراء',
        ayahNumber: 15,
        text: 'مَّنِ اهْتَدَىٰ فَإِنَّمَا يَهْتَدِي لِنَفْسِهِ',
        diffWordIndices: [0, 2, 3],
      },
      {
        surahName: 'يونس',
        ayahNumber: 108,
        text: 'فَمَنِ اهْتَدَىٰ فَإِنَّمَا يَهْتَدِي لِنَفْسِهِ',
        diffWordIndices: [0, 2, 3],
      },
      {
        surahName: 'الزمر',
        ayahNumber: 41,
        text: 'فَمَنِ اهْتَدَىٰ فَلِنَفْسِهِ',
        diffWordIndices: [0, 2],
      },
    ],
  },
  {
    id: 'mut-ikhlas-ahad',
    title: 'قُلْ هُوَ اللَّهُ أَحَدٌ (التوحيد)',
    primarySurah: 'سورة الإخلاص',
    surahIdLinks: ['ikhlas:1'],
    tip: 'تفرّدت سورة الإخلاص بلفظ «أَحَدٌ» لتأكيد نفي الشبيه والمثيل، بينما ورد «وَاحِدٌ» في آيات إثبات وحدانية الإله في البقرة والأنبياء.',
    verses: [
      {
        surahName: 'الإخلاص',
        ayahNumber: 1,
        text: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
        diffWordIndices: [3],
      },
      {
        surahName: 'البقرة',
        ayahNumber: 163,
        text: 'وَإِلَٰهُكُمْ إِلَٰهٌ وَاحِدٌ لَّا إِلَٰهَ إِلَّا هُوَ الرَّحْمَٰنُ الرَّحِيمُ',
        diffWordIndices: [1, 2],
      },
      {
        surahName: 'الأنبياء',
        ayahNumber: 108,
        text: 'قُلْ إِنَّمَا يُوحَىٰ إِلَيَّ أَنَّمَا إِلَٰهُكُمْ إِلَٰهٌ وَاحِدٌ',
        diffWordIndices: [5, 6],
      },
    ],
  },
  {
    id: 'mut-muawwidhat',
    title: 'قُلْ أَعُوذُ بِرَبِّ (المعوذتان)',
    primarySurah: 'المعوذتان',
    surahIdLinks: ['falaq:1', 'nas:1'],
    tip: 'تتشابه بداية السورتين في الثلاث كلمات الأولى، والفرق في المستعاذ به: «الْفَلَقِ» لدفع الشرور الخارجية، و«النَّاسِ» لدفع وسوسة الصدور.',
    verses: [
      {
        surahName: 'الفلق',
        ayahNumber: 1,
        text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ',
        diffWordIndices: [3],
      },
      {
        surahName: 'الناس',
        ayahNumber: 1,
        text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
        diffWordIndices: [3],
      },
    ],
  },
];

export function findMutashabihatForVerse(
  surahId: string,
  verseNumber: number
): MutashabihatGroup[] {
  const key = `${surahId}:${verseNumber}`;
  return MUTASHABIHAT_GROUPS.filter(
    (g) => g.surahIdLinks && g.surahIdLinks.includes(key)
  );
}
