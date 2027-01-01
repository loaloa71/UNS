export interface ForgottenSunnahItem {
  id: string;
  title: string;
  hadith: string;
  source: string;
  explanation: string;
  wirdTitle: string;
  wirdSubtitle: string;
  target: number;
  unit: string;
}

export interface ReligionLessonItem {
  id: string;
  category: 'aqidah' | 'fiqh' | 'seerah' | 'manners';
  categoryLabel: string;
  title: string;
  summary: string;
  details: string[];
  keyTakeaway: string;
}

export interface MuezzinVoice {
  id: string;
  name: string;
  location: string;
  toneNote: string;
  rawSoundFile: string; // Android res/raw audio file for offline Exact Alarm Adhan
  previewFreqs: number[]; // Gentle Hijaz-inspired harmonic preview if stream blocked
}

export const FORGOTTEN_SUNNAHS: ForgottenSunnahItem[] = [
  {
    id: 'sunnah-bed',
    title: 'نفض الفراش قبل النوم',
    hadith:
      '«إِذَا أَوَى أَحَدُكُمْ إِلَى فِرَاشِهِ فَلْيَنْفُضْ فِرَاشَهُ بِدَاخِلَةِ إِزَارِهِ، فَإِنَّهُ لَا يَدْرِي مَا خَلَفَهُ عَلَيْهِ».',
    source: 'متفق عليه',
    explanation:
      'سُنة نبوية يسيرة عند الذهاب للنوم: تنفض فراشك برفق ثلاث مرات مع التسمية، وفيها حفظٌ ونظافةٌ وراحةُ بال.',
    wirdTitle: 'نفض الفراش والتسمية قبل النوم',
    wirdSubtitle: 'سُنة نبوية يومية',
    target: 1,
    unit: 'مرة',
  },
  {
    id: 'sunnah-water',
    title: 'الشرب جالساً على ثلاث دُفعات',
    hadith:
      'كان النبي ﷺ «يَتَنَفَّسُ فِي الشَّرَابِ ثَلَاثاً» وكان ينهى عن الشرب قائماً.',
    source: 'صحيح مسلم',
    explanation:
      'التسمية قبل الشرب والجلوس وتقسيم الشربة على ثلاث دُفعات هادئة يبعث على السكينة ويُعين على الهضم.',
    wirdTitle: 'الشرب جالساً مع التسمية والحمد',
    wirdSubtitle: 'سُنة يومية مهجورة',
    target: 3,
    unit: 'مرة',
  },
  {
    id: 'sunnah-right',
    title: 'التيامن في اللبس والحذاء',
    hadith:
      '«إِذَا انْتَعَلَ أَحَدُكُمْ فَلْيَبْدَأْ بِالْيَمِينِ، وَإِذَا نَزَعَ فَلْيَبْدَأْ بِالشِّمَالِ».',
    source: 'متفق عليه',
    explanation:
      'ابدأ دائماً باليمين عند لبس الحذاء أو الثوب، وباليسار عند الخلع، مع استحضار نية اتباع النبي ﷺ.',
    wirdTitle: 'البدء باليمين عند اللبس',
    wirdSubtitle: 'سُنة نبوية يسيرة',
    target: 2,
    unit: 'مرة',
  },
  {
    id: 'sunnah-home',
    title: 'السلام والتسمية عند دخول البيت',
    hadith:
      '«يَا بُنَيَّ إِذَا دَخَلْتَ عَلَى أَهْلِكَ فَسَلِّمْ، يَكُنْ بَرَكَةً عَلَيْكَ وَعَلَى أَهْلِ بَيْتِكَ».',
    source: 'رواه الترمذي (حسن)',
    explanation:
      'حتى لو كان البيت خالياً قل: «السلام علينا وعلى عباد الله الصالحين» لتدخل البركة والسكينة منزلك.',
    wirdTitle: 'السلام عند دخول المنزل',
    wirdSubtitle: 'بركة لأهل البيت',
    target: 2,
    unit: 'مرة',
  },
  {
    id: 'sunnah-wudu',
    title: 'ركعتا سُنة الوضوء',
    hadith:
      '«مَا مِنْ مُسْلِمٍ يَتَوَضَّأُ فَيُحْسِنُ وُضُوءَهُ، ثُمَّ يَقُومُ فَيُصَلِّي رَكْعَتَيْنِ، إِلَّا وَجَبَتْ لَهُ الْجَنَّةُ».',
    source: 'صحيح مسلم',
    explanation:
      'دقيقتان هادئتان بعد الوضوء تُصلّي فيهما ركعتين بخشوع وحضور قلب.',
    wirdTitle: 'ركعتا سُنة الوضوء',
    wirdSubtitle: 'صلاة خفيفة عظيمة الأجر',
    target: 1,
    unit: 'مرة',
  },
];

export const KNOW_YOUR_RELIGION_CARDS: ReligionLessonItem[] = [
  {
    id: 'rel-1',
    category: 'aqidah',
    categoryLabel: 'العقيدة',
    title: 'أركان الإيمان الستة ببساطة',
    summary: 'الأساس الذي يقوم عليه يقين المسلم واطمئنان قلبه في الحياة.',
    details: [
      'الإيمان بالله وحده رباً وخالقاً ومستحقاً للعبادة.',
      'الإيمان بالملائكة، والكتب السماوية، وجميع الرسل عليهم السلام.',
      'الإيمان باليوم الآخر والبعث والحساب، وبالقدر خيره وشره.',
    ],
    keyTakeaway: 'الإيمان ليس كلمات تُقال فقط، بل نورٌ يظهر في الأخلاق والسكينة والعمل.',
  },
  {
    id: 'rel-2',
    category: 'aqidah',
    categoryLabel: 'العقيدة',
    title: 'معنى التوكل الحقيقي على الله',
    summary: 'كيف يجمع المؤمن بين الأخذ بالأسباب وراحة القلب؟',
    details: [
      'اعمل واجتهد واستشر وتعلّم قدر استطاعتك (أخذ بالأسباب).',
      'اترك النتيجة لتدبير الله الحكيم العليم دون قلق مفرط.',
      'تذكّر دوماً أن الخير فيما يختاره الله لك لا فيما تظنه فقط.',
    ],
    keyTakeaway: '«اعقلها وتوكّل» — اجتهادٌ في الجوارح وطمأنينةٌ في القلب.',
  },
  {
    id: 'rel-3',
    category: 'fiqh',
    categoryLabel: 'الفقه الميسر',
    title: 'مبطلات الوضوء باختصار',
    summary: 'أهم ما ينبغي معرفته للحفاظ على طهارة الصلاة بيسر ودون وسوسة.',
    details: [
      'خروج شيء من السبيلين.',
      'النوم العميق الذي يفقد الإنسان الإحساس بما حوله.',
      'زوال العقل بإغماء أو نحوه.',
    ],
    keyTakeaway: 'الأصل بقاء الطهارة ولا تنتقض بالشك، فاليقين لا يزول بالشك.',
  },
  {
    id: 'rel-4',
    category: 'fiqh',
    categoryLabel: 'الفقه الميسر',
    title: 'أفضل أوقات السنن الرواتب',
    summary: 'اثنتا عشرة ركعة خفيفة يُبنى لك بها بيت في الجنة.',
    details: [
      'ركعتان قبل صلاة الفجر (آكدها وأعظمها أجراً).',
      'أربع ركعات قبل الظهر وركعتان بعدها.',
      'ركعتان بعد المغرب، وركعتان بعد العشاء.',
    ],
    keyTakeaway: 'الرواتب تجبر ما قد يقع من سرحان أو نقص في الفريضة.',
  },
  {
    id: 'rel-5',
    category: 'seerah',
    categoryLabel: 'السيرة النبوية',
    title: 'رحمة النبي ﷺ بالأطفال وأهل بيته',
    summary: 'ملامح دافئة من يومياته ﷺ في المنزل ومع الصغار.',
    details: [
      'كان يخدم أهله في بيته ويعينهم في شؤون المنزل بتواضع.',
      'كان يُقبّل الصغار ويلاعبهم ويُقصّر صلاته أحياناً إن سمع بكاء طفل.',
      'لم يضرب خادماً ولا امرأة قط، وكان يتبسّم في وجوه الجميع.',
    ],
    keyTakeaway: 'أكمل الناس إيماناً أحسنهم خلقاً وألطفهم بأهل بيته.',
  },
  {
    id: 'rel-6',
    category: 'seerah',
    categoryLabel: 'السيرة النبوية',
    title: 'درس من عام الحزن ومعنى اللطف',
    summary: 'كيف يبدّل الله الضيق فرجاً بعد الصبر واليقين؟',
    details: [
      'رغم فقد أحب الناس إليه ﷺ، واصل دعوته برفقٍ ولم يدعُ على قومه.',
      'جاء العوض الإلهي برحلة الإسراء والمعراج تثبيتاً وجبراً لقلبه.',
      'بعد كل محنة صادق صبرها، يتهيّأ طريق جديد للنجاح والخير.',
    ],
    keyTakeaway: 'الصبر الجميل هو الثقة بأن رحمة الله أكبر من كل ظرف.',
  },
  {
    id: 'rel-7',
    category: 'manners',
    categoryLabel: 'أخلاق المسلم',
    title: 'حفظ اللسان وجمال الكلمة الطيبة',
    summary: 'كيف تكون كلماتك سبباً للبركة والقبول بين الناس؟',
    details: [
      'تجنّب الغيبة والنميمة والسخرية ولو على سبيل المزاح.',
      'اختر الألفاظ اللينة، فالكلمة الطيبة صدقةٌ وجبرُ خاطر.',
      'إذا لم تجد خيراً تقوله، فالصمت الهادئ أرقى وأسلم.',
    ],
    keyTakeaway: 'قليلٌ من الأدب والكلمة اللطيفة يفتح القلوب قبل الأبواب.',
  },
  {
    id: 'rel-8',
    category: 'manners',
    categoryLabel: 'أخلاق المسلم',
    title: 'الأمانة وإتقان العمل عبادة',
    summary: 'تحويل تفاصيل يومك ودراستك وعملك إلى أجر مستمر.',
    details: [
      'الإخلاص والصدق في المواعيد والالتزامات والوعود.',
      'إتقان المهمة ولو لم يراقبك أحد، لأن الله مطّلع عليك.',
      'احتساب النية في خدمة الآخرين ونفعهم.',
    ],
    keyTakeaway: 'إن الله يحب إذا عمل أحدكم عملاً أن يتقنه.',
  },
];

export const MUEZZIN_VOICES: MuezzinVoice[] = [
  {
    id: 'ali-mulla',
    name: 'علي أحمد ملا',
    location: 'أذان الحرم المكي',
    toneNote: 'مقام حجازي مهيب',
    rawSoundFile: 'adhan_ali_mulla.mp3',
    previewFreqs: [293.66, 329.63, 392.0, 369.99, 293.66],
  },
  {
    id: 'madinah',
    name: 'أذان المسجد النبوي',
    location: 'المدينة المنورة',
    toneNote: 'نبرة هادئة خاشعة',
    rawSoundFile: 'adhan_madinah.mp3',
    previewFreqs: [261.63, 293.66, 329.63, 392.0, 329.63],
  },
  {
    id: 'afasy-adhan',
    name: 'مشاري راشد العفاسي',
    location: 'الكويت',
    toneNote: 'صوت عذب ونقي',
    rawSoundFile: 'adhan_afasy.mp3',
    previewFreqs: [311.13, 349.23, 392.0, 466.16, 392.0],
  },
  {
    id: 'abdulbasit-adhan',
    name: 'عبد الباسط عبد الصمد',
    location: 'مصر',
    toneNote: 'أداء كلاسيكي مؤثر',
    rawSoundFile: 'adhan_abdulbasit.mp3',
    previewFreqs: [246.94, 293.66, 329.63, 369.99, 293.66],
  },
  {
    id: 'minshawi-adhan',
    name: 'محمد صديق المنشاوي',
    location: 'مصر',
    toneNote: 'خشوع ووقار',
    rawSoundFile: 'adhan_minshawi.mp3',
    previewFreqs: [220.0, 261.63, 329.63, 293.66, 220.0],
  },
];

let previewTimers: number[] = [];
let previewAudioCtx: AudioContext | null = null;

export function stopAdhanPreview(): void {
  previewTimers.forEach((t) => window.clearTimeout(t));
  previewTimers = [];
}

/**
 * Plays a short, calm, soft melodic phrase previewing the selected muezzin's tone.
 * Uses Web Audio API so it always responds reliably in offline/sandbox previews.
 */
export function playAdhanPreview(
  freqs: number[],
  onEnded: () => void
): void {
  stopAdhanPreview();
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) {
      previewTimers.push(window.setTimeout(onEnded, 1800));
      return;
    }

    if (!previewAudioCtx) {
      previewAudioCtx = new AudioContextClass();
    }
    if (previewAudioCtx.state === 'suspended') {
      void previewAudioCtx.resume();
    }

    const ctx = previewAudioCtx;
    const baseTime = ctx.currentTime;

    freqs.forEach((freq, i) => {
      const start = baseTime + i * 0.42;
      const dur = 0.55;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });

    const totalMs = freqs.length * 420 + 400;
    previewTimers.push(window.setTimeout(onEnded, totalMs));
  } catch {
    previewTimers.push(window.setTimeout(onEnded, 1800));
  }
}
