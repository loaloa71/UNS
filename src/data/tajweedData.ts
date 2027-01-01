export interface MakhrajZone {
  id: string;
  name: string;
  color: string;
  letters: string;
  description: string;
}

export interface TajweedRuleLesson {
  id: string;
  title: string;
  badgeColor: string;
  definition: string;
  letters: string;
  exampleWord: string;
  exampleSource: string;
  tip: string;
}

export interface TajweedMediaLesson {
  id: string;
  kind: 'video' | 'audio';
  scholar: string;
  series: string;
  title: string;
  durationSec: number;
  durationLabel: string;
  description: string;
}

export const TAJWEED_STUDY_BANNER =
  '/src/assets/images/tajweed_study_banner_1798646166453.jpg';
export const TAJWEED_MAKHARIJ_DIAGRAM =
  '/src/assets/images/tajweed_makharij_diagram_1798646166845.jpg';

export const MAKHARIJ_ZONES: MakhrajZone[] = [
  {
    id: 'jawf',
    name: 'الجوف (الفراغ)',
    color: '#be185d',
    letters: 'ا · و · ي (المدية)',
    description: 'الخلاء الممتد في الحلق والفم، وتخرج منه حروف المد الثلاثة.',
  },
  {
    id: 'halq',
    name: 'الحلق',
    color: '#4c758a',
    letters: 'ء هـ · ع ح · غ خ',
    description: 'ينقسم إلى أقصى الحلق ووسطه وأدناه، وتخرج منه حروف الإظهار الحلقي.',
  },
  {
    id: 'lisan',
    name: 'اللسان',
    color: '#15803d',
    letters: '١٨ حرفاً (ق ك ج ش ي ض ل ن ر ط د ت ص ز س ظ ذ ث)',
    description: 'أوسع مخارج الحروف، وتخرج منه أغلب الحروف العربية بتعاون اللسان مع الحنك والأسنان.',
  },
  {
    id: 'shafatan',
    name: 'الشفتان',
    color: '#c49a3a',
    letters: 'ف · ب · م · و (غير مدية)',
    description: 'تخرج منها الحروف الشفوية بانطباق الشفتين أو استدارتهما.',
  },
  {
    id: 'khayshoom',
    name: 'الخيشوم',
    color: '#0d7a64',
    letters: 'صوت الغنّة (في النون والميم)',
    description: 'التجويف الأنفي الخلفي الذي يخرج منه صوت الغنّة المصاحب للإدغام والإخفاء.',
  },
];

export const TAJWEED_RULES: TajweedRuleLesson[] = [
  {
    id: 'rule-izhar',
    title: 'الإظهار الحلقي',
    badgeColor: '#0d4f3c',
    definition:
      'نطق النون الساكنة أو التنوين بوضوح تام من غير غنّة زائدة إذا جاء بعدها أحد حروف الحلق.',
    letters: 'ء · هـ · ع · ح · غ · خ',
    exampleWord: 'مِنْ خَوْفٍ · عَلِيمٌ حَكِيمٌ',
    exampleSource: 'قريش: ٤',
    tip: 'أعطِ النون حقها الطبيعي ثم انتقل بسلاسة لحرف الحلق.',
  },
  {
    id: 'rule-idgham',
    title: 'الإدغام (بغنة وبغير غنة)',
    badgeColor: '#15803d',
    definition:
      'إدخال النون الساكنة أو التنوين في الحرف الذي بعدها ليصيرا حرفاً واحداً مشدداً.',
    letters: 'بغنة: (ي ن م و) · بغير غنة: (ل ر)',
    exampleWord: 'مِن وَلِيٍّ · مِن رَّبِّهِمْ',
    exampleSource: 'البقرة: ٥',
    tip: 'احفظ حروف الإدغام كلها في كلمة «يَرْمَلُونَ».',
  },
  {
    id: 'rule-iqlab',
    title: 'الإقلاب',
    badgeColor: '#0d7a64',
    definition:
      'قلب النون الساكنة أو التنوين ميماً مخفاة مع غنة عند ملاقاة حرف الباء.',
    letters: 'ب',
    exampleWord: 'مِن بَعْدِ · سَمِيعٌ بَصِيرٌ',
    exampleSource: 'البقرة: ٢٧',
    tip: 'ضع الشفتين برفق دون كزٍّ شديد عند نطق الميم المخفاة.',
  },
  {
    id: 'rule-ikhfa',
    title: 'الإخفاء الحقيقي',
    badgeColor: '#d97706',
    definition:
      'النطق بالنون الساكنة أو التنوين بصفة بين الإظهار والإدغام مع بقاء الغنة حركتين.',
    letters: 'ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك',
    exampleWord: 'مِن شَرِّ · أَنفُسَهُمْ',
    exampleSource: 'الفلق: ٢',
    tip: 'تكون الغنة مفخمة إذا كان الحرف بعدها مفخماً (ص ض ط ظ ق).',
  },
  {
    id: 'rule-qalqalah',
    title: 'القلقلة',
    badgeColor: '#2563eb',
    definition:
      'اضطراب واهتزاز خفيف في صوت الحرف الساكن عند خروجه من مخرجه.',
    letters: 'ق · ط · ب · ج · د (قُطْبُ جَدٍّ)',
    exampleWord: 'قُلْ هُوَ اللَّهُ أَحَدٌ · لَمْ يَلِدْ',
    exampleSource: 'الإخلاص: ١–٣',
    tip: 'لا تخلط صوت القلقلة بالفتحة أو الكسرة؛ تبقى محايدة وساكنة.',
  },
  {
    id: 'rule-madd',
    title: 'أحكام المدود',
    badgeColor: '#be185d',
    definition:
      'إطالة الصوت بحرف المد (الألف، الواو، الياء) مقدار حركتين في المد الطبيعي، وأكثر عند الهمز أو السكون.',
    letters: 'المد الطبيعي (٢) · المتصل والمنفصل (٤–٥) · اللازم (٦)',
    exampleWord: 'وَلَا الضَّالِّينَ · السَّمَاءِ',
    exampleSource: 'الفاتحة: ٧',
    tip: 'تدرّب على ميزان الحركات بالاستماع المتكرر للشيخ الحصري.',
  },
];

export const TAJWEED_MEDIA_LESSONS: TajweedMediaLesson[] = [
  {
    id: 'tj-ayman-1',
    kind: 'video',
    scholar: 'د. أيمن رشدي سويد',
    series: 'الإتقان لتلاوة القرآن',
    title: 'مخارج الحروف العربية بالصور التطبيقية',
    durationSec: 1680,
    durationLabel: '28 د',
    description: 'شرح مرئي منهجي لمخارج الجوف والحلق واللسان والشفتين والخيشوم.',
  },
  {
    id: 'tj-ayman-2',
    kind: 'video',
    scholar: 'د. أيمن رشدي سويد',
    series: 'الإتقان لتلاوة القرآن',
    title: 'أحكام النون الساكنة والتنوين عملياً',
    durationSec: 1500,
    durationLabel: '25 د',
    description: 'تطبيق مباشر على الإظهار والإدغام والإقلاب والإخفاء مع أمثلة من المصحف.',
  },
  {
    id: 'tj-ayman-3',
    kind: 'video',
    scholar: 'د. أيمن رشدي سويد',
    series: 'الإتقان لتلاوة القرآن',
    title: 'ضبط القلقلة ومقادير المدود',
    durationSec: 1320,
    durationLabel: '22 د',
    description: 'الأخطاء الشائعة في القلقلة وكيفية وزن حركات المد بدقة متناهية.',
  },
  {
    id: 'tj-husary-1',
    kind: 'audio',
    scholar: 'الشيخ محمود خليل الحصري',
    series: 'المصحف المعلّم',
    title: 'تعليم تلاوة سورة الفاتحة وقصار السور',
    durationSec: 1140,
    durationLabel: '19 د',
    description: 'ترديد هادئ ومُتقن لتصحيح مخارج الحروف وتثبيت الإخفاء والغنة.',
  },
  {
    id: 'tj-husary-2',
    kind: 'audio',
    scholar: 'الشيخ محمود خليل الحصري',
    series: 'أحكام التلاوة والتجويد',
    title: 'أسرار الوقف والابتداء في القرآن الكريم',
    durationSec: 1440,
    durationLabel: '24 د',
    description: 'دروس صوتية نفيسة لشيخ عموم المقارئ المصرية في إتقان الأداء القرآني.',
  },
];
