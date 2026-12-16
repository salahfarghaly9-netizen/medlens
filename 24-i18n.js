// MedLens — interface language, text size, dark mode.
// The app was written in English; this module keeps that English as the source of truth and
// translates the visible interface at the DOM level, so one dictionary covers every section
// without touching the data files. Content that comes from the data (drug names, ICD titles,
// LOINC names, lab ranges) is left in the language its source publishes: LOINC forbids
// machine translation, and a drug name is not a UI string.
import { toast } from './6-core.js';

const LANG_KEY = 'medlens:lang.v1';
const THEME_KEY = 'medlens:theme.v1';
const SIZE_KEY = 'medlens:textsize.v1';

const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

let L = read(LANG_KEY, 'en');
let theme = read(THEME_KEY, 'light');
let size = read(SIZE_KEY, 'md');

export const lang = () => L;
export const currentTheme = () => theme;
export const currentSize = () => size;

/* English source string → Arabic. Anything missing falls back to English rather than
   showing a machine guess. */
const AR = {
  // shell
  'Read · Search · Drugs': 'قراءة · بحث · مراجع',
  'Read · Search · Reference': 'قراءة · بحث · مراجع',
  'Menu': 'القائمة',
  'Home': 'الرئيسية',
  'Read': 'قراءة',
  'Search': 'بحث',
  'Doses': 'الجرعات',
  'Ranges': 'المعدلات',
  'Drugs': 'الأدوية',
  'Read a document, search a test or a drug': 'اقرأ مستند، دوّر على تحليل أو دوا',
  // home
  'Search everything': 'ابحث في كل حاجة',
  'Drugs · ICD-10 · tests': 'أدوية · أكواد · تحاليل',
  'Favourites': 'المفضلة',
  'Recent': 'آخر حاجات فتحتها',
  'Read & search': 'قراءة وبحث',
  'Reference': 'مراجع',
  'App': 'التطبيق',
  'Read a prescription': 'اقرأ روشتة',
  'Handwritten or printed — the app works out which': 'مكتوبة بخط اليد أو مطبوعة — التطبيق يعرف نوعها',
  'Read a lab report': 'اقرأ تقرير تحاليل',
  'Photograph the results page': 'صوّر صفحة النتائج',
  'Read an imaging report': 'اقرأ تقرير أشعة',
  'CT, MRI, ultrasound and X-ray reports': 'تقارير مقطعية ورنين وأشعة تليفزيونية وسينية',
  'Tests & imaging': 'التحاليل والأشعة',
  'ICD-10-PCS names and LOINC lab tests': 'أسماء ICD-10-PCS وتحاليل LOINC',
  'ICD-10 codes': 'أكواد ICD-10',
  'Arabic, Egyptian Arabic, English or a code': 'عربي، عامية، إنجليزي، أو كود',
  'Body map': 'خريطة الجسم',
  'Tap a region, see its ICD-10-CM codes': 'دوس على منطقة تشوف أكوادها',
  'Dose check': 'مراجعة الجرعة',
  'Paediatric and renal, with the working shown': 'للأطفال والكلى، بالحساب ظاهر',
  'Lab reference ranges': 'المعدلات المرجعية للتحاليل',
  'Unit, age band and source on every row': 'الوحدة والسن والمصدر في كل سطر',
  'Egyptian drug guide': 'دليل الأدوية المصري',
  '27,617 products, approximate prices': '٢٧٦١٧ صنف، أسعار تقريبية',
  'Settings': 'الإعدادات',
  'Language, display, key, data': 'اللغة والعرض والمفتاح والبيانات',
  'Data & offline': 'البيانات وأوفلاين',
  'Browse by group': 'اتصفح بالمجموعة',
  'All groups': 'كل المجموعات',
  'Show more': 'اعرض المزيد',
  'Dose & interactions': 'الجرعة والتفاعلات',
  'Barcode ': 'باركود ',
  'was ': 'كان ',
  'Model, key, sources and licences': 'الموديل والمفتاح والمصادر والتراخيص',
  'Install the app': 'ثبّت التطبيق',
  'Add it to your home screen': 'ضيفه على شاشة موبايلك',
  'About & privacy': 'عن التطبيق والخصوصية',
  'What is sent where, and what is kept': 'إيه اللي بيتبعت وفين، وإيه اللي بيتحفظ',
  'Pinned drugs': 'أدوية مثبتة',
  'Pinned codes': 'أكواد مثبتة',
  'pinned': 'مثبت',
  'Drug guide': 'دليل الأدوية',
  'Test': 'تحليل',
  'Section': 'قسم',
  'Drug': 'دوا',
  'Loading the catalogue…': 'بيحمّل الفهرس…',
  'Pinned to favourites': 'اتثبت في المفضلة',
  'Removed from favourites': 'اتشال من المفضلة',
  'Pin to favourites': 'ثبت في المفضلة',
  'Unpin from favourites': 'شيل من المفضلة',
  'Open in the drug guide': 'افتح في دليل الأدوية',
  'Open in ICD-10': 'افتح في الأكواد',
  'Open in tests': 'افتح في التحاليل',
  'Arabic name': 'الاسم العربي',
  'Active ingredient': 'المادة الفعالة',
  'Company': 'الشركة',
  'Class': 'المجموعة',
  'Barcode': 'الباركود',
  'Price': 'السعر',
  'Code': 'الكود',
  'English': 'إنجليزي',
  'Arabic': 'عربي',
  'Name': 'الاسم',
  'Modality': 'نوع الأشعة',
  'Source': 'المصدر',
  'not in the dataset': 'مش موجود في الداتا',
  // settings
  'Language': 'اللغة',
  'Interface language': 'لغة التطبيق',
  'The whole interface switches. Drug names, ICD-10 titles and LOINC test names stay in the language their source publishes.':
    'الواجهة كلها بتتغير. أسماء الأدوية وأكواد ICD-10 وأسماء تحاليل LOINC بتفضل بلغة مصدرها.',
  'Display': 'العرض',
  'Text size': 'حجم الخط',
  'Small': 'صغير',
  'Default': 'افتراضي',
  'Large': 'كبير',
  'Dark mode': 'الوضع الليلي',
  'On': 'مفتوح',
  'Off': 'مقفول',
  'Text size and dark mode apply to every section and are remembered on this device.': 'حجم الخط والوضع الليلي بيطبقوا على كل الأقسام وبيتحفظوا على الجهاز.',
  'AI reads': 'قراءة الذكاء الاصطناعي',
  'Gemini API key (optional)': 'مفتاح Gemini (اختياري)',
  'Optional: your own key instead of the app server. Stored on this device only.': 'اختياري: مفتاحك بدل سيرفر التطبيق. بيتحفظ على الجهاز بس.',
  'Save and test': 'احفظ واختبر',
  'Clear key': 'امسح المفتاح',
  'Model': 'الموديل',
  'Tap "Save and test" to load the models your key can use.': 'دوس "احفظ واختبر" لتحميل الموديلات اللي مفتاحك بيشغلها.',
  'Data & offline': 'البيانات وأوفلاين',
  'Clear cache': 'امسح الكاش',
  'Clears the saved copy of the app and the data files, then reloads. Your favourites and settings stay.':
    'بيمسح النسخة المحفوظة من التطبيق وملفات الداتا ويعيد التحميل. المفضلة والإعدادات بتفضل.',
  'Cache cleared': 'الكاش اتمسح',
  'Sources and limits': 'المصادر والحدود',
  'Engine': 'المحرك',
  'About': 'عن التطبيق',
  'A helper for reading and searching. Not a substitute for the original document or a clinical decision. Check every number and every name before you rely on it.':
    'مساعد للقراءة والبحث. مش بديل عن المستند الأصلي ولا عن القرار الطبي. راجع كل رقم وكل اسم قبل ما تعتمد عليه.',
  'Reads prescriptions, lab results and imaging reports, with ICD-10 search and the Egyptian drug guide.':
    'بيقرا الروشتات ونتايج التحاليل وتقارير الأشعة، مع بحث أكواد ICD-10 ودليل الأدوية المصري.',
  'Developer:': 'المطور:',
  'Tap a region, see that region\'s ICD-10-CM codes': 'دوس على منطقة تشوف أكوادها',
  'Trial version · use synthetic or redacted documents only': 'نسخة تجريبية · استخدم مستندات تجريبية أو محجوبة البيانات بس',
  'Drug names, active ingredients and prices from the open eg-drugs dataset (CC BY 4.0) — ':
    'أسماء الأدوية والمواد الفعالة والأسعار من مجموعة eg-drugs المفتوحة (CC BY 4.0) — ',
  '. Egyptian drug prices are set by EDA decree and recalculated every six months, so a price here can be out of date. Barcode is the safest way to match a pack.':
    '. أسعار الأدوية في مصر بتتحدد بقرار من هيئة الدواء وبتتحسب كل ست شهور، فأي سعر هنا ممكن يكون قديم. الباركود أضمن طريقة لمطابقة العلبة.',
  'Imaging names are the official ICD-10-PCS procedure descriptions (US CMS, public domain, FY 2027 file). Lab names are the official LOINC long common names (release 2.83), with the Arabic name only where the official Arabic (Jordan) variant has one — no machine translation is used, because the LOINC licence does not allow it. Nothing here is preparation or advice, and nothing describes what a result means. ':
    'أسماء الأشعة هي الأوصاف الرسمية لإجراءات ICD-10-PCS (من CMS الأمريكية، ملك عام، ملف ٢٠٢٧). أسماء التحاليل هي الأسماء الرسمية الطويلة في LOINC (إصدار ٢٫٨٣)، والاسم العربي بس لو النسخة العربية الرسمية (الأردن) فيها ترجمة — مفيش ترجمة آلية، لأن رخصة LOINC ما بتسمحش. مفيش هنا تحضير ولا نصيحة، ومفيش حاجة بتفسر معنى النتيجة. ',
  'Prices are approximate retail prices in EGP · dataset updated ': 'أسعار تقريبية بالجنيه المصري · آخر تحديث للداتا ',
  ' · check the pack before quoting a price': ' · راجع العلبة قبل ما تحدد سعر',

  '2026 · All rights reserved': '٢٠٢٦ · كل الحقوق محفوظة',
  'Version 1.0': 'الإصدار ١٫٠',
  'Install': 'تثبيت',
  'An icon on your home screen, no browser bar, works offline.': 'أيقونة على شاشة موبايلك، من غير شريط المتصفح، وبتشتغل أوفلاين.',
  // sections
  'ICD-10 search': 'بحث أكواد ICD-10',
  'Type Arabic, Egyptian Arabic, English, or a code': 'اكتب عربي، عامية، إنجليزي، أو كود',
  'Name, active ingredient or barcode — Arabic or English': 'اسم، مادة فعالة، أو باركود — عربي أو إنجليزي',
  'Imaging & lab tests': 'التحاليل والأشعة',
  'MRI brain, haemoglobin, creatinine, ultrasound…': 'رنين مخ، هيموجلوبين، كرياتينين، سونار…',
  'Document': 'مستند',
  'Labs': 'تحاليل',
  'Imaging': 'أشعة',
  'Take or choose an image': 'صوّر أو اختار صورة',
  'Open camera': 'افتح الكاميرا',
  'From gallery': 'من المعرض',
  'Copy': 'انسخ',
  'Copied': 'اتنسخ',
  'No results — try another word': 'مفيش نتايج — جرب كلمة تانية',
  'Type at least two letters. Try “panadol”, “بانادول”, “paracetamol”, or a barcode.':
    'اكتب حرفين على الأقل. جرب «panadol» أو «بانادول» أو «paracetamol» أو باركود.',
  'Scan the pack barcode': 'امسح باركود العلبة',
  'The camera stays on this device. Nothing is uploaded.': 'الكاميرا على الجهاز بس. مفيش حاجة بتترفع.',
  'Dose & interactions': 'الجرعة والتفاعلات',
  'price n/a': 'السعر مش متاح',
  'approx.': 'تقريبي',
  // body map
  'Head': 'الرأس', 'Eye': 'العين', 'Ear': 'الأذن', 'Nose and sinuses': 'الأنف والجيوب',
  'Throat and neck': 'الحلق والرقبة', 'Chest and lungs': 'الصدر والرئة', 'Heart': 'القلب',
  'Breast': 'الثدي', 'Upper abdomen': 'أعلى البطن', 'Lower abdomen and bowel': 'أسفل البطن والأمعاء',
  'Liver and biliary': 'الكبد والمرارة', 'Kidney and urinary': 'الكلى والمسالك',
  'Pelvis and genital': 'الحوض والأعضاء التناسلية', 'Back and spine': 'الظهر والعمود الفقري',
  'Upper limb': 'الطرف العلوي', 'Lower limb': 'الطرف السفلي', 'Skin': 'الجلد',
  'General and systemic': 'عام وجسماني',
  'A quick anatomical view of the ICD-10-CM code set. It is not a coding authority and not a substitute for checking the code before you use it.':
    'عرض تشريحي سريع لمجموعة أكواد ICD-10-CM. مش جهة تشفير ومش بديل عن مراجعة الكود قبل استخدامه.',
  'Body illustration: Servier Medical Art (smart.servier.com), CC BY 4.0':
    'رسمة الجسم: Servier Medical Art (smart.servier.com)، رخصة CC BY 4.0',
};

/* Strings that carry a number. Kept as patterns so a count never falls back to English. */
const PATTERNS = [
  [/^([\d,]+) products$/, '$1 صنف'],
  [/^([\d,]+) codes$/, '$1 كود'],
  [/^([\d,]+) tests$/, '$1 تحليل'],
  [/^([\d,]+) drugs$/, '$1 دوا'],
  [/^([\d,]+) regions · ([\d,]+) codes$/, '$1 منطقة · $2 كود'],
  [/^([\d,]+) pinned$/, '$1 مثبت'],
  [/^Last ([\d,]+)$/, 'آخر $1'],
  [/^([\d,]+) match$/, '$1 نتيجة'],
  [/^([\d,]+) matches$/, '$1 نتيجة'],
  [/^([\d,]+) matches found$/, '$1 نتيجة'],
  [/^First (\d+) matches — keep typing to narrow it down$/, 'أول $1 نتيجة — كمّل كتابة لتضييق البحث'],
  [/^First (\d+) matches — scroll for more$/, 'أول $1 نتيجة — انزل لتحميل المزيد'],
];

const PLACEHOLDERS = {
  'A drug, a code like J18, or a test name': 'دوا، كود زي J18، أو اسم تحليل',
  'Type Arabic, Egyptian Arabic, English, or a code': 'اكتب عربي، عامية، إنجليزي، أو كود',
  'Name, active ingredient or barcode — Arabic or English': 'اسم، مادة فعالة، أو باركود — عربي أو إنجليزي',
  'MRI brain, haemoglobin, creatinine, ultrasound…': 'رنين مخ، هيموجلوبين، كرياتينين، سونار…',
  'AIza…': 'AIza…',
};

const SKIP_TAGS = { SCRIPT: 1, STYLE: 1, CODE: 1, INPUT: 1, TEXTAREA: 1, SELECT: 1 };
const AR_RE = /[\u0600-\u06FF]/;

function translateText(s) {
  const raw = s;
  const lead = raw.match(/^\s*/)[0];
  const tail = raw.match(/\s*$/)[0];
  const core = raw.trim();
  if (!core) return null;
  if (AR_RE.test(core)) return null;
  if (AR[core] != null) return lead + AR[core] + tail;
  for (const [re, rep] of PATTERNS) if (re.test(core)) return lead + core.replace(re, rep) + tail;
  return null;
}

/* Walk a subtree and translate the text it holds. Data-driven nodes opt out with
   data-no-i18n, and anything inside an element that carries it is skipped. */
export function translateDom(root) {
  if (!root) return;
  if (L === 'en') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const p = n.parentElement;
      if (!p) return NodeFilter.FILTER_REJECT;
      if (SKIP_TAGS[p.tagName]) return NodeFilter.FILTER_REJECT;
      if (p.closest('[data-no-i18n]')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const next = translateText(n.nodeValue);
    if (next != null) n.nodeValue = next;
  }
  for (const inp of root.querySelectorAll('input[placeholder]')) {
    const ph = PLACEHOLDERS[inp.getAttribute('placeholder')];
    if (ph) inp.setAttribute('placeholder', ph);
  }
  for (const b of root.querySelectorAll('[title]')) {
    const tt = AR[b.getAttribute('title')];
    if (tt) b.setAttribute('title', tt);
  }
}

export function applyLang() {
  document.documentElement.lang = L;
  document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.setAttribute('data-lang', L);
}

export function setLang(next, opts = {}) {
  L = next === 'ar' ? 'ar' : 'en';
  write(LANG_KEY, L);
  applyLang();
  if (opts.silent !== true) toast(L === 'ar' ? 'اللغة اتغيرت للعربي' : 'Language set to English');
  document.dispatchEvent(new CustomEvent('medlens:lang'));
}

export function applyTheme(next) {
  theme = next === 'dark' ? 'dark' : 'light';
  write(THEME_KEY, theme);
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
}

export function setTheme(next) {
  applyTheme(next);
  document.dispatchEvent(new CustomEvent('medlens:theme'));
}

export function applySize(next) {
  size = ['sm', 'md', 'lg'].indexOf(next) >= 0 ? next : 'md';
  write(SIZE_KEY, size);
  document.documentElement.setAttribute('data-size', size);
}

export function setSize(next) {
  applySize(next);
  document.dispatchEvent(new CustomEvent('medlens:size'));
}

/* Called once at boot, before the first view is painted. */
export function initPrefs() {
  applyLang();
  applyTheme(theme);
  applySize(size);
  /* Re-translate whatever the app renders next, without every renderer having to know
     about language. Views re-render on interaction, so watch the main region. */
  let queued = false;
  const obs = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (L !== 'en') translateDom(document.getElementById('main') || document.body);
    });
  });
  obs.observe(document.body, { childList: true, subtree: true });
  translateDom(document.body);
  document.addEventListener('medlens:lang', () => {
    /* a language switch re-renders the shell strings already in the DOM; the observer
       handles the views as they rebuild */
    translateDom(document.body);
  });
}
