import {
  AdhkarEntry,
  CitySchedule,
  HadithItem,
  PodcastEpisode,
  SurahItem,
  TasbihPhrase,
  WirdItem,
} from '../types';

export const CITY_SCHEDULES: CitySchedule[] = [
  {
    id: 'riyadh',
    name: 'الرياض',
    country: 'المملكة العربية السعودية',
    prayers: [
      { key: 'fajr', label: 'الفجر', time24: '05:14' },
      { key: 'dhuhr', label: 'الظهر', time24: '11:58' },
      { key: 'asr', label: 'العصر', time24: '15:09' },
      { key: 'maghrib', label: 'المغرب', time24: '17:27' },
      { key: 'isha', label: 'العشاء', time24: '18:57' },
    ],
  },
  {
    id: 'makkah',
    name: 'مكة المكرمة',
    country: 'المملكة العربية السعودية',
    prayers: [
      { key: 'fajr', label: 'الفجر', time24: '05:38' },
      { key: 'dhuhr', label: 'الظهر', time24: '12:24' },
      { key: 'asr', label: 'العصر', time24: '15:39' },
      { key: 'maghrib', label: 'المغرب', time24: '17:58' },
      { key: 'isha', label: 'العشاء', time24: '19:28' },
    ],
  },
  {
    id: 'cairo',
    name: 'القاهرة',
    country: 'جمهورية مصر العربية',
    prayers: [
      { key: 'fajr', label: 'الفجر', time24: '05:18' },
      { key: 'dhuhr', label: 'الظهر', time24: '11:59' },
      { key: 'asr', label: 'العصر', time24: '14:46' },
      { key: 'maghrib', label: 'المغرب', time24: '17:06' },
      { key: 'isha', label: 'العشاء', time24: '18:30' },
    ],
  },
  {
    id: 'dubai',
    name: 'دبي',
    country: 'الإمارات العربية المتحدة',
    prayers: [
      { key: 'fajr', label: 'الفجر', time24: '05:40' },
      { key: 'dhuhr', label: 'الظهر', time24: '12:22' },
      { key: 'asr', label: 'العصر', time24: '15:25' },
      { key: 'maghrib', label: 'المغرب', time24: '17:44' },
      { key: 'isha', label: 'العشاء', time24: '19:14' },
    ],
  },
  {
    id: 'amman',
    name: 'عمّان',
    country: 'المملكة الأردنية الهاشمية',
    prayers: [
      { key: 'fajr', label: 'الفجر', time24: '05:12' },
      { key: 'dhuhr', label: 'الظهر', time24: '11:48' },
      { key: 'asr', label: 'العصر', time24: '14:28' },
      { key: 'maghrib', label: 'المغرب', time24: '16:45' },
      { key: 'isha', label: 'العشاء', time24: '18:10' },
    ],
  },
];

export const INITIAL_AWRAD: WirdItem[] = [
  {
    id: 'wird-quran',
    title: 'قراءة صفحتين قرآن بعد الصلاة',
    subtitle: 'ورد التلاوة اليومي',
    completed: 4,
    target: 10,
    unit: 'صفحة',
    targetStep: 2,
    completeStep: 2,
  },
  {
    id: 'wird-istighfar',
    title: 'استغفار',
    subtitle: 'أستغفر الله العظيم وأتوب إليه',
    completed: 33,
    target: 100,
    unit: 'مرة',
    targetStep: 10,
    completeStep: 1,
  },
  {
    id: 'wird-salawat',
    title: 'الصلاة على النبي ﷺ',
    subtitle: 'اللهم صلّ وسلّم على نبينا محمد',
    completed: 20,
    target: 50,
    unit: 'مرة',
    targetStep: 10,
    completeStep: 1,
  },
  {
    id: 'wird-adhkar',
    title: 'أذكار الصباح والمساء',
    subtitle: 'حصن المسلم اليومي',
    completed: 1,
    target: 2,
    unit: 'فترة',
    targetStep: 1,
    completeStep: 1,
  },
];

export const TASBIH_PHRASES: TasbihPhrase[] = [
  {
    id: 'subhanallah',
    text: 'سُبْحَانَ اللَّهِ',
    translation: 'تنزيه لله عن كل نقص',
    defaultTarget: 33,
  },
  {
    id: 'alhamdulillah',
    text: 'الْحَمْدُ لِلَّهِ',
    translation: 'شكرٌ وثناءٌ لله تعالى',
    defaultTarget: 33,
  },
  {
    id: 'allahuakbar',
    text: 'اللَّهُ أَكْبَرُ',
    translation: 'تعظيم وإجلال لخالق الكون',
    defaultTarget: 34,
  },
  {
    id: 'astaghfirullah',
    text: 'أَسْتَغْفِرُ اللَّهَ',
    translation: 'طلب المغفرة والرحمة',
    defaultTarget: 100,
  },
  {
    id: 'lailaha',
    text: 'لَا إِلَهَ إِلَّا اللَّهُ',
    translation: 'أفضل الذكر وتجديد الإيمان',
    defaultTarget: 100,
  },
  {
    id: 'subhanallah_wabihamdih',
    text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    translation: 'خفيفة على اللسان ثقيلة في الميزان',
    defaultTarget: 100,
  },
];

export const ADHKAR_LIST: AdhkarEntry[] = [
  {
    id: 'm1',
    category: 'morning',
    text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
    reward: 'ذكر الصباح الجامع · رواه مسلم',
    target: 1,
  },
  {
    id: 'm2',
    category: 'morning',
    text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.',
    reward: 'لم يضرّه شيء · ثلاث مرات',
    target: 3,
  },
  {
    id: 'm3',
    category: 'morning',
    text: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا.',
    reward: 'كان حقًّا على الله أن يرضيه · ثلاث مرات',
    target: 3,
  },
  {
    id: 'm4',
    category: 'morning',
    text: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ.',
    reward: 'دعاء الكفاية والتوفيق · مرة واحدة',
    target: 1,
  },
  {
    id: 'e1',
    category: 'evening',
    text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
    reward: 'ذكر المساء الجامع · رواه مسلم',
    target: 1,
  },
  {
    id: 'e2',
    category: 'evening',
    text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',
    reward: 'حفظٌ في الليل · ثلاث مرات',
    target: 3,
  },
  {
    id: 'e3',
    category: 'evening',
    text: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ.',
    reward: 'أذكار المساء · رواه الترمذي',
    target: 1,
  },
  {
    id: 'p1',
    category: 'after_prayer',
    text: 'أَسْتَغْفِرُ اللَّهَ (ثلاثاً)، اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.',
    reward: 'عقب السلام من الفريضة · رواه مسلم',
    target: 1,
  },
  {
    id: 'p2',
    category: 'after_prayer',
    text: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ.',
    reward: 'وصية النبي لمعاذ · مرة بعد كل صلاة',
    target: 1,
  },
  {
    id: 'p3',
    category: 'after_prayer',
    text: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَاللَّهُ أَكْبَرُ.',
    reward: '٣٣ مرة لكل تسبيحة · غفرت خطاياه',
    target: 33,
  },
];

export const QURAN_SURAHS: SurahItem[] = [
  {
    id: 'fatihah',
    number: 1,
    name: 'سورة الفاتحة',
    revelationType: 'مكية',
    versesCountLabel: '٧ آيات',
    intro: 'أم الكتاب وأعظم سورة في القرآن الكريم، تُفتتح بها كل ركعة من صلواتنا.',
    verses: [
      {
        number: 1,
        text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
        tafsir: 'أبدأ قراءتي مستعينًا باسم الله المتصف بالرحمة الواسعة والرحمة الخاصة بعباده المؤمنين.',
      },
      {
        number: 2,
        text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
        tafsir: 'الثناء الكامل لله وحده، خالق الكون ومربّي جميع الخلق بنعمه الظاهرة والباطنة.',
      },
      {
        number: 3,
        text: 'الرَّحْمَٰنِ الرَّحِيمِ',
        tafsir: 'تأكيد على سعة رحمته التي سبقت غضبه وتشمل العباد في الدنيا والآخرة.',
      },
      {
        number: 4,
        text: 'مَالِكِ يَوْمِ الدِّينِ',
        tafsir: 'المتفرّد بالملك والحكم العادل يوم القيامة، يوم يُجزى كل إنسان بعمله.',
      },
      {
        number: 5,
        text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
        tafsir: 'نخصّك وحدك بالعبادة والطاعة، وبك وحدك نستعين في أمور ديننا ودنيانا.',
      },
      {
        number: 6,
        text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
        tafsir: 'وفّقنا وثبّتنا على طريق الحق والهدى الذي لا اعوجاج فيه.',
      },
      {
        number: 7,
        text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
        tafsir: 'طريق الأنبياء والصديقين والصالحين الذين أنعمت عليهم بالعلم والعمل، بعيدًا عن الجهل أو العناد.',
      },
    ],
  },
  {
    id: 'ikhlas',
    number: 112,
    name: 'سورة الإخلاص',
    revelationType: 'مكية',
    versesCountLabel: '٤ آيات',
    intro: 'تعدل ثلث القرآن الكريم، وتُرسّخ عقيدة التوحيد الخالص لله سبحانه.',
    verses: [
      {
        number: 1,
        text: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
        tafsir: 'أعلن يا محمد أن الله هو الواحد الأحد المتفرد بالكمال والعبودية.',
      },
      {
        number: 2,
        text: 'اللَّهُ الصَّمَدُ',
        tafsir: 'السيد الكامل الذي تقصده الخلائق جميعها في حاجاتها، وهو غنيٌّ عن كل ما سواه.',
      },
      {
        number: 3,
        text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
        tafsir: 'منزّه عن الولد والوالد، فلا أصل له قبله ولا فرع بعده.',
      },
      {
        number: 4,
        text: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
        tafsir: 'ليس له مثيل ولا نظير ولا شبيه في أسمائه وصفاته وأفعاله.',
      },
    ],
  },
  {
    id: 'falaq',
    number: 113,
    name: 'سورة الفلق',
    revelationType: 'مكية',
    versesCountLabel: '٥ آيات',
    intro: 'إحدى المعوذتين للحفظ والاستعاذة بالله من كل شر ظاهر أو خفي.',
    verses: [
      {
        number: 1,
        text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ',
        tafsir: 'ألجأ وأعتصم برب الصبح الذي يفلقه بنوره من ظلمة الليل.',
      },
      {
        number: 2,
        text: 'مِن شَرِّ مَا خَلَقَ',
        tafsir: 'أستعيذ به من أذى وشر جميع المخلوقات.',
      },
      {
        number: 3,
        text: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ',
        tafsir: 'ومن شر الليل إذا أظلم واشتدّ سكونه وما يظهر فيه من مخاوف.',
      },
      {
        number: 4,
        text: 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ',
        tafsir: 'ومن شر السحرة والمؤذين الذين يسعون للإفساد.',
      },
      {
        number: 5,
        text: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
        tafsir: 'ومن شر الحاسد إذا أظهر حسده وتمنى زوال النعمة عن غيره.',
      },
    ],
  },
  {
    id: 'nas',
    number: 114,
    name: 'سورة الناس',
    revelationType: 'مكية',
    versesCountLabel: '٦ آيات',
    intro: 'خاتمة المصحف الشريف، وفيها الاستعاذة بالله من الوسوسة والقلق القلبي.',
    verses: [
      {
        number: 1,
        text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
        tafsir: 'أعتصم بربّ البشر الذي يدبّر شؤونهم ويرعاهم.',
      },
      {
        number: 2,
        text: 'مَلِكِ النَّاسِ',
        tafsir: 'مالك أمور الناس أجمعين، لا معقّب لحكمه.',
      },
      {
        number: 3,
        text: 'إِلَٰهِ النَّاسِ',
        tafsir: 'معبود الناس بحق لا معبود سواه.',
      },
      {
        number: 4,
        text: 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ',
        tafsir: 'من شر الشيطان الذي يوسوس عند الغفلة ويبتعد عند ذكر الله.',
      },
      {
        number: 5,
        text: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ',
        tafsir: 'يلقي الخواطر المزعجة في القلوب ليصدّها عن الطمأنينة والهدى.',
      },
      {
        number: 6,
        text: 'مِنَ الْجِنَّةِ وَالنَّاسِ',
        tafsir: 'سواء جاءت الوسوسة من شياطين الجن أو من رفقاء السوء من البشر.',
      },
    ],
  },
  {
    id: 'ayat-kursi',
    number: 2,
    name: 'آية الكرسي',
    revelationType: 'مدنية',
    versesCountLabel: 'سورة البقرة · ٢٥٥',
    intro: 'أعظم آية في كتاب الله، يُستحب قراءتها عقب الصلوات وعند النوم.',
    verses: [
      {
        number: 255,
        text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
        tafsir: 'آية التوحيد العظيم: الله حيٌّ لا يموت، قائم بتدبير الكون بلا نوم ولا تعب، عالم بكل شيء، محيط بالسموات والأرض حفظًا وقدرةً وعظمةً.',
      },
    ],
  },
];

export const HADITH_LIST: HadithItem[] = [
  {
    id: 'h1',
    category: 'dhikr',
    title: 'أحبّ الكلام إلى الله',
    text: '«كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ».',
    narrator: 'أبو هريرة رضي الله عنه',
    source: 'صحيح البخاري (6406) · صحيح مسلم (2694)',
    isnad:
      'حدّثنا زهير بن حرب، قال: حدّثنا جرير، عن عمارة بن القعقاع، عن أبي زرعة، عن أبي هريرة، عن النبي ﷺ.',
    grade: 'sahih',
    gradeLabel: 'صحيح',
    scholar: 'متفق عليه (البخاري ومسلم)',
    reflection: 'أثرٌ عظيم في دقائق معدودة؛ اجعلها رفيقتك في أوقات الانتظار والمسير.',
  },
  {
    id: 'h2',
    category: 'virtues',
    title: 'أحبّ الأعمال أدومها',
    text: '«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ تَعَالَى أَدْوَمُهَا وَإِنْ قَلَّ».',
    narrator: 'عائشة أم المؤمنين رضي الله عنها',
    source: 'صحيح البخاري (6464) · صحيح مسلم (783)',
    isnad:
      'حدّثنا عبد الله بن مسلمة، عن مالك، عن هشام بن عروة، عن أبيه، عن عائشة رضي الله عنها أن النبي ﷺ قاله.',
    grade: 'sahih',
    gradeLabel: 'صحيح',
    scholar: 'متفق عليه (البخاري ومسلم)',
    reflection: 'القليل المستمر من القرآن والاستغفار يبني قلبًا ثابتًا وأثرًا باقيًا.',
  },
  {
    id: 'h3',
    category: 'serenity',
    title: 'السكينة في الرضا والقلب',
    text: '«عَجَبًا لِأَمْرِ الْمُؤْمِنِ، إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ، إِنْ أَصَابَتْهُ سَرَّاءُ شَكَرَ فَكَانَ خَيْرًا لَهُ، وَإِنْ أَصَابَتْهُ ضَرَّاءُ صَبَرَ فَكَانَ خَيْرًا لَهُ».',
    narrator: 'صهيب الرومي رضي الله عنه',
    source: 'صحيح مسلم (2999)',
    isnad:
      'حدّثنا هداب بن خالد، قال: حدّثنا حماد بن سلمة، عن ثابت البناني، عن عبد الرحمن بن أبي ليلى، عن صهيب رضي الله عنه، عن رسول الله ﷺ.',
    grade: 'sahih',
    gradeLabel: 'صحيح',
    scholar: 'أخرجه مسلم في صحيحه',
    reflection: 'الشكر عند النعمة والصبر عند الابتلاء يحوّلان كل يوم إلى طمأنينة وأجر.',
  },
  {
    id: 'h4',
    category: 'manners',
    title: 'الابتسامة صدقة',
    text: '«تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ».',
    narrator: 'أبو ذر الغفاري رضي الله عنه',
    source: 'سنن الترمذي (1956)',
    isnad:
      'حدّثنا عباس بن عبد العظيم العنبري، قال: حدّثنا النضر بن محمد، عن عكرمة بن عمار، عن أبي زميل سماك بن الوليد، عن مالك بن مرثد، عن أبيه، عن أبي ذر رضي الله عنه.',
    grade: 'hasan',
    gradeLabel: 'حسن',
    scholar: 'الترمذي: حسن غريب (صحّحه الألباني بشواهده)',
    reflection: 'اللطف وبشاشة الوجه عبادة يسيرة تدخل السرور على قلوب من حولك.',
  },
  {
    id: 'h5',
    category: 'manners',
    title: 'رفقٌ يزيّن كل عمل',
    text: '«إِنَّ الرِّفْقَ لَا يَكُونُ فِي شَيْءٍ إِلَّا زَانَهُ، وَلَا يُنْزَعُ مِنْ شَيْءٍ إِلَّا شَانَهُ».',
    narrator: 'عائشة أم المؤمنين رضي الله عنها',
    source: 'صحيح مسلم (2594)',
    isnad:
      'حدّثنا عبيد الله بن معاذ، قال: حدّثنا أبي، قال: حدّثنا شعبة، عن المقدام بن شريح، عن أبيه، عن عائشة زوج النبي ﷺ.',
    grade: 'sahih',
    gradeLabel: 'صحيح',
    scholar: 'أخرجه مسلم في صحيحه',
    reflection: 'تعامل مع نفسك ومع الناس برفق وهدوء، فالقسوة تُذهب بركة الأشياء.',
  },
  {
    id: 'h6',
    category: 'dhikr',
    title: 'فضل الاستغفار الدائم',
    text: '«وَاللَّهِ إِنِّي لَأَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ فِي الْيَوْمِ أَكْثَرَ مِنْ سَبْعِينَ مَرَّةً».',
    narrator: 'أبو هريرة رضي الله عنه',
    source: 'صحيح البخاري (6307)',
    isnad:
      'حدّثنا أبو اليمان، أخبرنا شعيب، عن الزهري، قال: أخبرني أبو سلمة بن عبد الرحمن، قال: سمعت أبا هريرة رضي الله عنه.',
    grade: 'sahih',
    gradeLabel: 'صحيح',
    scholar: 'أخرجه البخاري في صحيحه',
    reflection: 'الاستغفار يفتح أبواب السكينة والرزق، فابدأ يومك به واختمه به.',
  },
  {
    id: 'h7',
    category: 'manners',
    title: 'رحمة الصغير وتوقير الكبير',
    text: '«لَيْسَ مِنَّا مَنْ لَمْ يَرْحَمْ صَغِيرَنَا وَيَعْرِفْ شَرَفَ كَبِيرِنَا».',
    narrator: 'عبد الله بن عمرو رضي الله عنهما',
    source: 'سنن الترمذي (1919) · سنن أبي داود (4943)',
    isnad:
      'حدّثنا محمد بن عبد الأعلى الصنعاني، حدّثنا سفيان بن عيينة، عن ابن أبي نجيح، عن عمرو بن شعيب، عن أبيه، عن جده عبد الله بن عمرو.',
    grade: 'hasan',
    gradeLabel: 'حسن',
    scholar: 'الترمذي: حسن صحيح',
    reflection: 'التراحم بين الأجيال أساس المودة والاحترام داخل الأسرة والمجتمع.',
  },
  {
    id: 'h8',
    category: 'virtues',
    title: 'صوموا تصحّوا (لفظٌ مشتهِر ضعيف)',
    text: '«صُومُوا تَصِحُّوا».',
    narrator: 'أبو هريرة رضي الله عنه',
    source: 'المعجم الأوسط للطبراني (8312)',
    isnad:
      'رواه الطبراني من طريق زهير بن محمد، عن سهيل بن أبي صالح، عن أبيه، عن أبي هريرة مرفوعاً.',
    grade: 'daif',
    gradeLabel: 'ضعيف',
    scholar: 'ضعّفه العراقي والألباني (وإن كان معناه الطبي صحيحاً)',
    reflection: 'مثالٌ على أهمية التحقق من درجة الحديث قبل نسبته للنبي ﷺ مع ثبوت فضل الصيام في أحاديث صحيحة أخرى.',
  },
  {
    id: 'h9',
    category: 'serenity',
    title: 'الجنة تحت أقدام الأمهات (بهذا اللفظ)',
    text: '«الْجَنَّةُ تَحْتَ أَقْدَامِ الأُمَّهَاتِ».',
    narrator: 'أنس بن مالك رضي الله عنه',
    source: 'مسند الشهاب القضاعي (119)',
    isnad:
      'رواه من طريق موسى بن محمد بن عطاء (وفيه ضعف شديد)، عن أبي المليح، عن أنس بن مالك مرفوعاً.',
    grade: 'daif',
    gradeLabel: 'ضعيف',
    scholar: 'ضعّفه ابن عدي والألباني؛ ويُغني عنه الحديث الحسن «الزم رجلها فثمَّ الجنة»',
    reflection: 'مكانة الأم عظيمة ثابتة في القرآن والصحيح، ولكن نتحرّى الدقة في الرواية والألفاظ.',
  },
];

export function formatTime12Arabic(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${mStr} ${period}`;
}

export function getNextPrayerInfo(
  city: CitySchedule,
  now: Date
): {
  nextPrayerKey: string;
  nextPrayerLabel: string;
  remainingText: string;
  nextTimeFormatted: string;
} {
  const nowSeconds =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const candidates = city.prayers.map((p) => {
    const [h, m] = p.time24.split(':').map(Number);
    return {
      ...p,
      secondsOfDay: h * 3600 + m * 60,
    };
  });

  let next = candidates.find((p) => p.secondsOfDay > nowSeconds);
  let diffSeconds: number;

  if (next) {
    diffSeconds = next.secondsOfDay - nowSeconds;
  } else {
    next = candidates[0];
    diffSeconds = 24 * 3600 - nowSeconds + next.secondsOfDay;
  }

  const hh = Math.floor(diffSeconds / 3600);
  const mm = Math.floor((diffSeconds % 3600) / 60);
  const ss = diffSeconds % 60;

  return {
    nextPrayerKey: next.key,
    nextPrayerLabel: `صلاة ${next.label}`,
    remainingText: `${String(hh).padStart(2, '0')}:${String(mm).padStart(
      2,
      '0'
    )}:${String(ss).padStart(2, '0')}`,
    nextTimeFormatted: formatTime12Arabic(next.time24),
  };
}

export function getHijriDateLabel(now: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {
    return 'ربيع الآخر ١٤٤٨ هـ';
  }
}

export function getGregorianDateLabel(now: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(now);
  } catch {
    return now.toLocaleDateString('ar');
  }
}

export const PODCAST_EPISODES: PodcastEpisode[] = [
  {
    id: 'pod-waei-1',
    show: 'بودكاست وعي',
    title: 'كيف نعود إلى الصلاة بقلب حاضر؟',
    description: 'حوار هادئ حول الخشوع ومعالجة الفتور في العبادات اليومية.',
    durationSec: 2580,
    durationLabel: '43 د',
    thumbnail: '/src/assets/images/podcast_waei_1798642708216.jpg',
    host: 'أحمد عامر وحازم الصديق',
  },
  {
    id: 'pod-eh-1',
    show: 'إيه المشكلة',
    title: 'ليه بنحس بالضيق رغم توفر النعم؟',
    description: 'نظرة إيمانية ونفسية متزنة حول الرضا والسكينة وسط زحام الحياة.',
    durationSec: 2940,
    durationLabel: '49 د',
    thumbnail: '/src/assets/images/podcast_eh_elmoshkela_1798642708149.jpg',
    host: 'أمير منير ومحمد الغليظ',
  },
  {
    id: 'pod-fahem-1',
    show: 'بودكاست فاهم',
    title: 'القرآن وهدوء النفس في الأوقات الصعبة',
    description: 'تأملات عملية في بناء علاقة يومية دافئة مع آيات الله وتدبرها.',
    durationSec: 3360,
    durationLabel: '56 د',
    thumbnail: '/src/assets/images/podcast_fahem_1798642708955.jpg',
    host: 'د. عبد الرحمن ذاكر',
  },
  {
    id: 'pod-waei-2',
    show: 'بودكاست وعي',
    title: 'أثر الاستغفار والذكر على بركة الوقت',
    description: 'خطوات بسيطة للحفاظ على أوراد الصباح والمساء رغم الانشغال.',
    durationSec: 2100,
    durationLabel: '35 د',
    thumbnail: '/src/assets/images/podcast_waei_1798642708216.jpg',
    host: 'أحمد عامر وحازم الصديق',
  },
];

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

