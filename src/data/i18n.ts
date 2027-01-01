import {
  AppLanguage,
  CalculationMethodOption,
  DstMode,
  PrayerKey,
  TabId,
  TextTranslation,
} from '../types';

export interface UiStrings {
  dir: 'rtl' | 'ltr';
  locale: string;
  appName: string;
  nav: Record<TabId, string>;
  nextPrayer: string;
  prayerTimeAt: string;
  remaining: string;
  prayers: Record<PrayerKey, string>;
  dstActiveNote: string;
  dstWinterNote: string;
  awradTitle: string;
  awradHint: string;
  addWirdBtn: string;
  editLabel: string;
  targetLabel: string;
  tasbihTitle: string;
  resetLabel: string;
  translateBtn: string;
  hideTranslationBtn: string;
  transliterationLabel: string;
  englishTranslationLabel: string;
  settingsTitle: string;
  settingsAria: string;
  notifAria: string;
  languageSection: string;
  locationSection: string;
  detectLocationBtn: string;
  detectingLabel: string;
  currentCityLabel: string;
  calcMethodLabel: string;
  dstSection: string;
  dstAuto: string;
  dstSummer: string;
  dstWinter: string;
  dstSystemDetectedOn: string;
  dstSystemDetectedOff: string;
  autoShowTranslations: string;
  autoShowTranslationsHint: string;
  closeLabel: string;
  savedLabel: string;
}

export const UI_STRINGS: Record<AppLanguage, UiStrings> = {
  ar: {
    dir: 'rtl',
    locale: 'ar-EG',
    appName: '[ أُنْـس | UNS]',
    nav: {
      home: 'الرئيسية',
      adhkar: 'الأذكار',
      quran: 'المصحف',
      audio: 'الصوتيات',
      library: 'المكتبة',
      students: 'الطلاب',
    },
    nextPrayer: 'الصلاة القادمة',
    prayerTimeAt: 'الموعد',
    remaining: 'الوقت المتبقي',
    prayers: {
      fajr: 'الفجر',
      dhuhr: 'الظهر',
      asr: 'العصر',
      maghrib: 'المغرب',
      isha: 'العشاء',
    },
    dstActiveNote: 'التوقيت الصيفي (+١ س)',
    dstWinterNote: 'التوقيت الشتوي',
    awradTitle: 'أوراد اليوم',
    awradHint: 'انقر للعدّ أو (+) للهدف',
    addWirdBtn: 'إضافة ورد أو عادة جديدة',
    editLabel: 'تعديل',
    targetLabel: 'هدف',
    tasbihTitle: 'السبحة الإلكترونية',
    resetLabel: 'تصفير',
    translateBtn: 'الترجمة والنطق',
    hideTranslationBtn: 'إخفاء الترجمة',
    transliterationLabel: 'النطق بالحروف اللاتينية',
    englishTranslationLabel: 'الترجمة الإنجليزية',
    settingsTitle: 'الإعدادات',
    settingsAria: 'فتح الإعدادات',
    notifAria: 'إظهار إشعار تحفيزي',
    languageSection: 'لغة التطبيق',
    locationSection: 'الموقع الجغرافي وطريقة الحساب',
    detectLocationBtn: 'تحديد الموقع تلقائياً',
    detectingLabel: 'جاري تحديد الموقع...',
    currentCityLabel: 'المدينة الحالية',
    calcMethodLabel: 'طريقة الحساب المعتمدة',
    dstSection: 'التوقيت الصيفي والشتوي',
    dstAuto: 'تلقائي (نظام الهاتف)',
    dstSummer: 'صيفي (+١ س)',
    dstWinter: 'شتوي',
    dstSystemDetectedOn: 'حالة النظام الحالية: التوقيت الصيفي مفعّل',
    dstSystemDetectedOff: 'حالة النظام الحالية: التوقيت الشتوي',
    autoShowTranslations: 'إظهار الترجمة تلقائياً',
    autoShowTranslationsHint: 'عرض الترجمة والنطق اللاتيني أسفل الأذكار والآيات والأحاديث',
    closeLabel: 'إغلاق',
    savedLabel: 'تم الحفظ',
  },
  en: {
    dir: 'ltr',
    locale: 'en-US',
    appName: '[ أُنْـس | UNS]',
    nav: {
      home: 'Home',
      adhkar: 'Adhkar',
      quran: 'Quran',
      audio: 'Audio',
      library: 'Library',
      students: 'Study',
    },
    nextPrayer: 'Next Prayer',
    prayerTimeAt: 'At',
    remaining: 'Time left',
    prayers: {
      fajr: 'Fajr',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
    },
    dstActiveNote: 'Daylight Saving (+1h)',
    dstWinterNote: 'Standard Time',
    awradTitle: 'Daily Awrad',
    awradHint: 'Tap to count or (+) for goal',
    addWirdBtn: 'Add new wird or habit',
    editLabel: 'Edit',
    targetLabel: 'goal',
    tasbihTitle: 'Digital Tasbih',
    resetLabel: 'Reset',
    translateBtn: 'Translate',
    hideTranslationBtn: 'Hide',
    transliterationLabel: 'Transliteration',
    englishTranslationLabel: 'English Meaning',
    settingsTitle: 'Settings',
    settingsAria: 'Open settings',
    notifAria: 'Preview daily reminder',
    languageSection: 'App Language',
    locationSection: 'Location & Calculation Method',
    detectLocationBtn: 'Detect location automatically',
    detectingLabel: 'Detecting location...',
    currentCityLabel: 'Current city',
    calcMethodLabel: 'Calculation method',
    dstSection: 'Daylight Saving Time (DST)',
    dstAuto: 'Auto (System)',
    dstSummer: 'Summer (+1h)',
    dstWinter: 'Winter',
    dstSystemDetectedOn: 'Device status: Daylight Saving active',
    dstSystemDetectedOff: 'Device status: Standard winter time',
    autoShowTranslations: 'Always show translations',
    autoShowTranslationsHint: 'Display English meaning & transliteration below Arabic texts',
    closeLabel: 'Close',
    savedLabel: 'Saved',
  },
  fr: {
    dir: 'ltr',
    locale: 'fr-FR',
    appName: '[ أُنْـس | UNS]',
    nav: {
      home: 'Accueil',
      adhkar: 'Adhkar',
      quran: 'Coran',
      audio: 'Audio',
      library: 'Hadiths',
      students: 'Études',
    },
    nextPrayer: 'Prochaine prière',
    prayerTimeAt: 'À',
    remaining: 'Temps restant',
    prayers: {
      fajr: 'Fajr',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
    },
    dstActiveNote: 'Heure d’été (+1h)',
    dstWinterNote: 'Heure d’hiver',
    awradTitle: 'Awrad du jour',
    awradHint: 'Touchez pour compter ou (+) objectif',
    addWirdBtn: 'Ajouter un dhikr ou habitude',
    editLabel: 'Modifier',
    targetLabel: 'objectif',
    tasbihTitle: 'Tasbih électronique',
    resetLabel: 'Zéro',
    translateBtn: 'Traduction',
    hideTranslationBtn: 'Masquer',
    transliterationLabel: 'Translittération',
    englishTranslationLabel: 'Traduction anglaise',
    settingsTitle: 'Paramètres',
    settingsAria: 'Ouvrir les paramètres',
    notifAria: 'Aperçu de rappel quotidien',
    languageSection: 'Langue de l’application',
    locationSection: 'Localisation & Méthode',
    detectLocationBtn: 'Détecter ma position',
    detectingLabel: 'Détection en cours...',
    currentCityLabel: 'Ville actuelle',
    calcMethodLabel: 'Méthode de calcul',
    dstSection: 'Heure d’été / d’hiver',
    dstAuto: 'Auto (Système)',
    dstSummer: 'Été (+1h)',
    dstWinter: 'Hiver',
    dstSystemDetectedOn: 'Système : heure d’été active',
    dstSystemDetectedOff: 'Système : heure d’hiver standard',
    autoShowTranslations: 'Afficher les traductions',
    autoShowTranslationsHint: 'Afficher sens et phonétique sous les textes arabes',
    closeLabel: 'Fermer',
    savedLabel: 'Enregistré',
  },
  ur: {
    dir: 'rtl',
    locale: 'ur-PK',
    appName: '[ أُنْـس | UNS]',
    nav: {
      home: 'مرکزی',
      adhkar: 'اذکار',
      quran: 'قرآن',
      audio: 'آڈیو',
      library: 'احادیث',
      students: 'مطالعہ',
    },
    nextPrayer: 'اگلی نماز',
    prayerTimeAt: 'وقت',
    remaining: 'باقی وقت',
    prayers: {
      fajr: 'فجر',
      dhuhr: 'ظہر',
      asr: 'عصر',
      maghrib: 'مغرب',
      isha: 'عشاء',
    },
    dstActiveNote: 'گرمائی وقت (+1 گھنٹہ)',
    dstWinterNote: 'معیاری وقت',
    awradTitle: 'آج کے اوراد',
    awradHint: 'شمار کیلئے ٹیپ کریں یا (+) ہدف',
    addWirdBtn: 'نیا ورد یا عادت شامل کریں',
    editLabel: 'ترمیم',
    targetLabel: 'ہدف',
    tasbihTitle: 'ڈیجیٹل تسبیح',
    resetLabel: 'صفر کریں',
    translateBtn: 'ترجمہ و تلفظ',
    hideTranslationBtn: 'چھپائیں',
    transliterationLabel: 'لاطینی تلفظ',
    englishTranslationLabel: 'انگریزی ترجمہ',
    settingsTitle: 'ترتیبات',
    settingsAria: 'ترتیبات کھولیں',
    notifAria: 'یاد دہانی دیکھیں',
    languageSection: 'ایپ کی زبان',
    locationSection: 'مقام اور حساب کا طریقہ',
    detectLocationBtn: 'خودکار مقام تلاش کریں',
    detectingLabel: 'مقام تلاش کیا جا رہا ہے...',
    currentCityLabel: 'موجودہ شہر',
    calcMethodLabel: 'منظور شدہ حسابی طریقہ',
    dstSection: 'گرمائی / سرمائی وقت',
    dstAuto: 'خودکار (سسٹم)',
    dstSummer: 'گرمائی (+1 گھنٹہ)',
    dstWinter: 'سرمائی',
    dstSystemDetectedOn: 'آلہ: گرمائی وقت فعال ہے',
    dstSystemDetectedOff: 'آلہ: معیاری سرمائی وقت',
    autoShowTranslations: 'ترجمہ خودکار دکھائیں',
    autoShowTranslationsHint: 'عربی متن کے نیچے ترجمہ اور تلفظ دکھائیں',
    closeLabel: 'بند کریں',
    savedLabel: 'محفوظ',
  },
};

export const LANGUAGE_OPTIONS: {
  id: AppLanguage;
  nativeName: string;
  subLabel: string;
}[] = [
  { id: 'ar', nativeName: 'العربية', subLabel: 'Arabic' },
  { id: 'en', nativeName: 'English', subLabel: 'الإنجليزية' },
  { id: 'fr', nativeName: 'Français', subLabel: 'الفرنسية' },
  { id: 'ur', nativeName: 'اردو', subLabel: 'Urdu' },
];

export const CALCULATION_METHODS: CalculationMethodOption[] = [
  {
    id: 'egypt',
    labelAr: 'الهيئة المصرية العامة للمساحة',
    labelEn: 'Egyptian General Authority of Survey',
    labelFr: 'Autorité générale égyptienne',
    labelUr: 'مصری جنرل سروے اتھارٹی',
  },
  {
    id: 'umm_al_qura',
    labelAr: 'تقويم أم القرى — مكة المكرمة',
    labelEn: 'Umm al-Qura University, Makkah',
    labelFr: 'Université Umm al-Qura, La Mecque',
    labelUr: 'ام القریٰ یونیورسٹی، مکہ',
  },
  {
    id: 'mwl',
    labelAr: 'رابطة العالم الإسلامي',
    labelEn: 'Muslim World League',
    labelFr: 'Ligue islamique mondiale',
    labelUr: 'رابطہ عالم اسلامی',
  },
  {
    id: 'dubai',
    labelAr: 'دائرة الشؤون الإسلامية بدبي',
    labelEn: 'Dubai Islamic Affairs',
    labelFr: 'Affaires islamiques de Dubaï',
    labelUr: 'دبئی اسلامک افیئرز',
  },
  {
    id: 'jordan',
    labelAr: 'وزارة الأوقاف الأردنية',
    labelEn: 'Jordan Ministry of Awqaf',
    labelFr: 'Ministère jordanien des Awqaf',
    labelUr: 'اردن وزارت اوقاف',
  },
  {
    id: 'isna',
    labelAr: 'الجمعية الإسلامية بأمريكا الشمالية (ISNA)',
    labelEn: 'Islamic Society of North America (ISNA)',
    labelFr: 'ISNA — Amérique du Nord',
    labelUr: 'اسنا — شمالی امریکہ',
  },
];

export const CITY_DEFAULT_METHOD: Record<string, string> = {
  cairo: 'egypt',
  riyadh: 'umm_al_qura',
  makkah: 'umm_al_qura',
  dubai: 'dubai',
  amman: 'jordan',
};

export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  riyadh: { lat: 24.7136, lng: 46.6753 },
  makkah: { lat: 21.3891, lng: 39.8579 },
  cairo: { lat: 30.0444, lng: 31.2357 },
  dubai: { lat: 25.2048, lng: 55.2708 },
  amman: { lat: 31.9454, lng: 35.9284 },
};

export function findNearestCityId(lat: number, lng: number): string {
  let closest = 'cairo';
  let minDist = Number.POSITIVE_INFINITY;
  for (const [id, coords] of Object.entries(CITY_COORDS)) {
    const dLat = lat - coords.lat;
    const dLng = lng - coords.lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < minDist) {
      minDist = dist;
      closest = id;
    }
  }
  return closest;
}

export function getCalcMethodLabel(
  methodId: string,
  lang: AppLanguage
): string {
  const found =
    CALCULATION_METHODS.find((m) => m.id === methodId) ?? CALCULATION_METHODS[0];
  if (lang === 'en') return found.labelEn;
  if (lang === 'fr') return found.labelFr;
  if (lang === 'ur') return found.labelUr;
  return found.labelAr;
}

/**
 * Checks whether the user's device timezone is currently observing Daylight Saving Time.
 */
export function isSystemDSTActive(now: Date = new Date()): boolean {
  const janOffset = new Date(now.getFullYear(), 0, 1).getTimezoneOffset();
  const julOffset = new Date(now.getFullYear(), 6, 1).getTimezoneOffset();
  const standardOffset = Math.max(janOffset, julOffset);
  return now.getTimezoneOffset() < standardOffset;
}

export function getDstHourShift(mode: DstMode, now: Date = new Date()): number {
  if (mode === 'summer') return 1;
  if (mode === 'winter') return 0;
  return isSystemDSTActive(now) ? 1 : 0;
}

export function shiftTime24(time24: string, hourShift: number): string {
  if (hourShift === 0) return time24;
  const [hStr, mStr] = time24.split(':');
  const h = (Number(hStr) + hourShift + 24) % 24;
  return `${String(h).padStart(2, '0')}:${mStr}`;
}

export const ADHKAR_TRANSLATIONS: Record<string, TextTranslation> = {
  m1: {
    transliteration:
      'Asbahna wa asbahal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa ala kulli shay’in qadir.',
    translation:
      'We have entered the morning and with it all dominion belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone without partner.',
  },
  m2: {
    transliteration:
      'Bismillahil-ladhi la yadurru ma’asmihi shay’un fil-ardi wa la fis-sama’i wa huwas-Sami’ul-Alim.',
    translation:
      'In the Name of Allah, with whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.',
  },
  m3: {
    transliteration:
      'Raditu billahi Rabban, wa bil-Islami dinan, wa bi-Muhammadin (sallallahu alayhi wa sallam) Nabiyyan.',
    translation:
      'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace be upon him) as my Prophet.',
  },
  m4: {
    transliteration:
      'Ya Hayyu ya Qayyum birahmatika astaghith, aslih li sha’ni kullahu wa la takilni ila nafsi tarfata ayn.',
    translation:
      'O Ever-Living, O Sustainer of all, in Your mercy I seek relief. Rectify all my affairs and do not leave me to myself even for the blink of an eye.',
  },
  e1: {
    transliteration:
      'Amsayna wa amsal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah.',
    translation:
      'We have reached the evening and with it all sovereignty belongs to Allah, and all praise is due to Allah alone.',
  },
  e2: {
    transliteration: 'A’udhu bi kalimatillahit-tammati min sharri ma khalaq.',
    translation:
      'I seek refuge in the perfect words of Allah from the evil of what He has created.',
  },
  e3: {
    transliteration:
      'Allahumma bika amsayna, wa bika asbahna, wa bika nahya, wa bika namutu, wa ilaykal-masir.',
    translation:
      'O Allah, by You we enter the evening and by You we enter the morning; by You we live and die, and to You is the final return.',
  },
  p1: {
    transliteration:
      'Astaghfirullah (3x). Allahumma Antas-Salam wa minkas-salam, tabarakta ya Dhal-Jalali wal-Ikram.',
    translation:
      'I seek Allah’s forgiveness (3 times). O Allah, You are Peace and from You comes peace; blessed are You, O Possessor of majesty and honor.',
  },
  p2: {
    transliteration:
      'Allahumma a’inni ala dhikrika, wa shukrika, wa husni ibadatik.',
    translation:
      'O Allah, help me to remember You, to be grateful to You, and to worship You in the best manner.',
  },
  p3: {
    transliteration: 'SubhanAllah, walhamdulillah, wa Allahu Akbar.',
    translation: 'Glory be to Allah, all praise is for Allah, and Allah is the Greatest.',
  },
};

export const VERSE_TRANSLATIONS: Record<string, TextTranslation> = {
  'fatihah:1': {
    transliteration: 'Bismillahir-Rahmanir-Rahim',
    translation: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
  },
  'fatihah:2': {
    transliteration: 'Al-hamdu lillahi Rabbil-alamin',
    translation: 'All praise is due to Allah, Lord of the worlds.',
  },
  'fatihah:3': {
    transliteration: 'Ar-Rahmanir-Rahim',
    translation: 'The Entirely Merciful, the Especially Merciful.',
  },
  'fatihah:4': {
    transliteration: 'Maliki yawmid-din',
    translation: 'Sovereign of the Day of Recompense.',
  },
  'fatihah:5': {
    transliteration: 'Iyyaka na’budu wa iyyaka nasta’in',
    translation: 'It is You we worship and You we ask for help.',
  },
  'fatihah:6': {
    transliteration: 'Ihdinas-siratal-mustaqim',
    translation: 'Guide us to the straight path.',
  },
  'fatihah:7': {
    transliteration:
      'Siratal-ladhina an’amta alayhim ghayril-maghdubi alayhim wa lad-dallin',
    translation:
      'The path of those upon whom You have bestowed favor, not of those who have evoked anger or of those who are astray.',
  },
  'ikhlas:1': {
    transliteration: 'Qul huwa Allahu ahad',
    translation: 'Say: He is Allah, the One and Only.',
  },
  'ikhlas:2': {
    transliteration: 'Allahus-Samad',
    translation: 'Allah, the Eternal Refuge.',
  },
  'ikhlas:3': {
    transliteration: 'Lam yalid wa lam yulad',
    translation: 'He neither begets nor is born.',
  },
  'ikhlas:4': {
    transliteration: 'Wa lam yakun lahu kufuwan ahad',
    translation: 'Nor is there to Him any equivalent.',
  },
  'falaq:1': {
    transliteration: 'Qul a’udhu bi Rabbil-falaq',
    translation: 'Say: I seek refuge in the Lord of daybreak.',
  },
  'falaq:2': {
    transliteration: 'Min sharri ma khalaq',
    translation: 'From the evil of that which He created.',
  },
  'falaq:3': {
    transliteration: 'Wa min sharri ghasiqin idha waqab',
    translation: 'And from the evil of darkness when it settles.',
  },
  'falaq:4': {
    transliteration: 'Wa min sharrin-naffathati fil-uqad',
    translation: 'And from the evil of the blowers in knots.',
  },
  'falaq:5': {
    transliteration: 'Wa min sharri hasidin idha hasad',
    translation: 'And from the evil of an envier when he envies.',
  },
  'nas:1': {
    transliteration: 'Qul a’udhu bi Rabbin-nas',
    translation: 'Say: I seek refuge in the Lord of mankind.',
  },
  'nas:2': {
    transliteration: 'Malikin-nas',
    translation: 'The Sovereign of mankind.',
  },
  'nas:3': {
    transliteration: 'Ilahin-nas',
    translation: 'The God of mankind.',
  },
  'nas:4': {
    transliteration: 'Min sharril-waswasil-khannas',
    translation: 'From the evil of the retreating whisperer.',
  },
  'nas:5': {
    transliteration: 'Alladhi yuwaswisu fi sudurin-nas',
    translation: 'Who whispers into the breasts of mankind.',
  },
  'nas:6': {
    transliteration: 'Minal-jinnati wan-nas',
    translation: 'From among the jinn and mankind.',
  },
  'ayat-kursi:255': {
    transliteration:
      'Allahu la ilaha illa huwal-Hayyul-Qayyum, la ta’khudhuhu sinatun wa la nawm...',
    translation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth.',
  },
};

export const HADITH_TRANSLATIONS: Record<string, TextTranslation> = {
  h1: {
    transliteration:
      'Kalimatani khafifatani alal-lisan, thaqilatani fil-mizan, habibatani ilar-Rahman: SubhanAllahi wa bihamdihi, SubhanAllahil-Azim.',
    translation:
      'Two words are light on the tongue, heavy on the scale, and beloved to the Most Merciful: Glory be to Allah and praise Him; Glory be to Allah the Supreme.',
  },
  h2: {
    transliteration: 'Ahabbul-a’mali ilallahi ta’ala adwamuha wa in qall.',
    translation:
      'The most beloved deeds to Allah are the most consistent ones, even if they are small.',
  },
  h3: {
    transliteration:
      'Ajaban li-amril-mu’min, inna amrahu kullahu khayr; in asabathu sarra’u shakar, wa in asabathu darra’u sabar.',
    translation:
      'How wonderful is the affair of the believer! All of it is good: if ease reaches him he gives thanks, and if hardship reaches him he is patient.',
  },
  h4: {
    transliteration: 'Tabassumuka fi wajhi akhika laka sadaqah.',
    translation: 'Your smile in the face of your brother is charity.',
  },
  h5: {
    transliteration:
      'Innar-rifqa la yakunu fi shay’in illa zanah, wa la yunza’u min shay’in illa shanah.',
    translation:
      'Gentleness is never found in anything except that it beautifies it, and never removed from anything except that it mars it.',
  },
  h6: {
    transliteration:
      'Wallahi inni la-astaghfirullaha wa atubu ilayhi fil-yawmi akthara min sab’ina marrah.',
    translation:
      'By Allah, I seek forgiveness from Allah and turn to Him in repentance more than seventy times a day.',
  },
  h7: {
    transliteration:
      'Laysa minna man lam yarham saghirana wa ya’rif sharafa kabirana.',
    translation:
      'He is not one of us who does not show mercy to our young and recognize the honor of our elders.',
  },
  h8: {
    transliteration: 'Sumu tasihhu.',
    translation:
      'Fast and you will be healthy (graded weak in chain by scholars, though the benefits of fasting are well known).',
  },
  h9: {
    transliteration: 'Al-jannatu tahta aqdam al-ummahat.',
    translation:
      'Paradise lies beneath the feet of mothers (this exact wording is graded weak; the authentic narration states: “Stay by her feet, for there is Paradise”).',
  },
};
