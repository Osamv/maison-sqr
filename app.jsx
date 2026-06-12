// app.jsx — Maison Æther atelier app (production build)
// Realistic perfumery: essential oils / absolutes / CO2 extracts measured in ml,
// perfumer's alcohol base, bottle sizes, concentration grades, and a real order flow.
const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ═════════════════════════════════════════════════════════════════════════
//  ⚙️ CONFIGURE BEFORE GOING LIVE
//  Replace with your WhatsApp number in international format (no + or spaces).
//  Example for Saudi Arabia: '9665XXXXXXXX'
const OWNER_WHATSAPP = '966538930787';
// ═════════════════════════════════════════════════════════════════════════

// ───── Real ingredient catalog ───────────────────────────────────────────
// Genuine perfumery raw materials: steam-distilled essential oils, solvent-
// extracted absolutes, CO2 extracts, resinoids and IFRA-compliant accords.
const INGREDIENTS = [
  { id: 'taif_rose',  name: 'Taif Rose Otto',     ar: 'ورد طائفي',
    botanical: 'Rosa damascena', method: 'Steam-distilled essential oil', origin: 'Taif, Saudi Arabia',
    family: 'Floral · Heart',  color: '#b15265', note: 'Damask rose, just-cut, still wet.' },
  { id: 'oud',        name: 'Cambodian Oud Oil',  ar: 'دهن عود كمبودي',
    botanical: 'Aquilaria crassna', method: 'Hydro-distilled agarwood oil', origin: 'Pursat, Cambodia',
    family: 'Wood · Base',     color: '#4b2c18', note: 'Dark forests, burning slowly.' },
  { id: 'sandalwood', name: 'Mysore Sandalwood',  ar: 'صندل مايسوري',
    botanical: 'Santalum album', method: 'Steam-distilled heartwood oil', origin: 'Mysore, India',
    family: 'Wood · Base',     color: '#a38461', note: 'A library, hands on the spine.' },
  { id: 'bergamot',   name: 'Bergamot FCF',       ar: 'برغموت',
    botanical: 'Citrus bergamia', method: 'Cold-pressed peel oil · furocoumarin-free', origin: 'Calabria, Italy',
    family: 'Citrus · Top',    color: '#d6c46a', note: 'Cold sun on Sicilian rind.' },
  { id: 'jasmine',    name: 'Jasmine Absolute',   ar: 'ياسمين',
    botanical: 'Jasminum grandiflorum', method: 'Solvent-extracted absolute', origin: 'Grasse, France',
    family: 'Floral · Heart',  color: '#ecdcb0', note: 'Night air, hot stone.' },
  { id: 'vanilla',    name: 'Vanilla Absolute',   ar: 'فانيليا',
    botanical: 'Vanilla planifolia', method: 'Solvent-extracted absolute', origin: 'Madagascar',
    family: 'Gourmand · Base', color: '#c89a55', note: 'A soft warmth, like dusk on skin.' },
  { id: 'saffron',    name: 'Saffron CO₂',        ar: 'زعفران',
    botanical: 'Crocus sativus', method: 'Supercritical CO₂ extract', origin: 'Khorasan',
    family: 'Spice · Heart',   color: '#c0793a', note: 'A red thread, expensive.' },
  { id: 'amber',      name: 'Amber Accord',       ar: 'عنبر',
    botanical: 'Cistus ladaniferus + Styrax tonkinensis', method: 'Labdanum resinoid · benzoin Siam', origin: 'Andalusia / Laos',
    family: 'Resin · Base',    color: '#a86a2c', note: 'Resin worn smooth by candlelight.' },
  { id: 'musk',       name: 'White Musk',         ar: 'مسك أبيض',
    botanical: 'Galaxolide®', method: 'IFRA-compliant synthetic musk', origin: 'IFF, Netherlands',
    family: 'Musk · Base',     color: '#e8d3a8', note: 'A whisper of bare cotton.' },
  { id: 'patchouli',  name: 'Aged Patchouli',     ar: 'باتشولي',
    botanical: 'Pogostemon cablin', method: 'Steam-distilled · cellar-aged dark oil', origin: 'Sulawesi, Indonesia',
    family: 'Wood · Base',     color: '#6e4f33', note: 'Wet earth after first rain.' },
  { id: 'vetiver',    name: 'Haitian Vetiver',    ar: 'نجيل الهند',
    botanical: 'Chrysopogon zizanioides', method: 'Steam-distilled root oil', origin: 'Les Cayes, Haiti',
    family: 'Wood · Base',     color: '#5f5a3a', note: 'Smoked grass, dry rivers.' },
  { id: 'marine',     name: 'Marine Accord',      ar: 'نفحة بحرية',
    botanical: 'Calone 1951® + mineral notes', method: 'IFRA-compliant aquatic accord', origin: 'Synthesis',
    family: 'Marine · Top',    color: '#a8bcc4', note: 'Brine, sun on shoulders.' },
];

const byId = Object.fromEntries(INGREDIENTS.map(i => [i.id, i]));
const MAX_OILS = 6;

// ───── Bottle sizes & concentration grades ──────────────────────────────
const BOTTLE_SIZES = [30, 50, 100]; // ml
const CONCENTRATIONS = {
  edt:     { label: 'Eau de Toilette',  ar: 'ماء تواليت',  short: 'EDT',     oilPct: 0.10 },
  edp:     { label: 'Eau de Parfum',    ar: 'ماء عطر',     short: 'EDP',     oilPct: 0.18 },
  extrait: { label: 'Extrait de Parfum', ar: 'خلاصة عطر',  short: 'Extrait', oilPct: 0.25 },
};
const WATER_PCT = 0.02; // distilled water, rounds the alcohol bite

// Alcohol base — the real thing
const ALCOHOL_SPEC = 'Perfumer’s alcohol — Ethanol 96% v/v, cosmetic grade (SD Alcohol 40-B, denatured)';
const ALCOHOL_SPEC_AR = 'كحول عطري — إيثانول ٩٦٪، درجة تجميلية (SD 40-B مُحوَّل الصفة)';

const r1 = v => Math.round(v * 10) / 10;
const fmt = v => r1(v).toFixed(1);

// ───── Mood presets (ratios of the oil budget) ──────────────────────────
const MOODS = {
  seductive:  { label: 'Seductive',      ar: 'إغراء',        mix: { oud: 28, amber: 24, taif_rose: 22, vanilla: 18, musk: 8 } },
  fresh:      { label: 'Fresh',          ar: 'منعش',         mix: { bergamot: 32, marine: 28, jasmine: 18, musk: 16, vetiver: 6 } },
  royal:      { label: 'Royal',          ar: 'ملكي',         mix: { oud: 30, saffron: 26, amber: 22, taif_rose: 14, sandalwood: 8 } },
  mysterious: { label: 'Mysterious',     ar: 'غامض',         mix: { oud: 30, saffron: 20, patchouli: 18, amber: 18, musk: 14 } },
  clean:      { label: 'Clean',          ar: 'نقي',          mix: { musk: 38, bergamot: 24, jasmine: 18, marine: 12, sandalwood: 8 } },
  winter:     { label: 'Winter',         ar: 'شتاء',         mix: { vanilla: 30, amber: 26, sandalwood: 20, oud: 16, saffron: 8 } },
  summer:     { label: 'Summer',         ar: 'صيف',          mix: { bergamot: 34, marine: 24, jasmine: 18, musk: 14, taif_rose: 10 } },
  evening:    { label: 'Luxury Evening', ar: 'سهرة فاخرة',   mix: { amber: 26, sandalwood: 22, taif_rose: 20, vanilla: 16, vetiver: 16 } },
};

// ───── Sound (synthesized, very subtle) ─────────────────────────────────
function useSfx(enabled) {
  const ctxRef = useRef(null);
  const getCtx = () => {
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    return ctxRef.current;
  };

  const click = useCallback(() => {
    if (!enabled) return;
    try {
      const ctx = getCtx();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 1800;
      g.gain.value = 0.0001;
      o.connect(g).connect(ctx.destination);
      const t = ctx.currentTime;
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.start(t); o.stop(t + 0.1);
    } catch (e) {}
  }, [enabled]);

  const pour = useCallback(() => {
    if (!enabled) return;
    try {
      const ctx = getCtx();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        data[i] = (Math.random() * 2 - 1) * (1 - t) * 0.18 * Math.sin(t * 80);
      }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 2;
      const g = ctx.createGain(); g.gain.value = 0.35;
      src.connect(f).connect(g).connect(ctx.destination);
      src.start();
    } catch (e) {}
  }, [enabled]);

  const chime = useCallback(() => {
    if (!enabled) return;
    try {
      const ctx = getCtx();
      [880, 1320, 1760].forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.value = 0.0001;
        o.connect(g).connect(ctx.destination);
        const t = ctx.currentTime + i * 0.08;
        g.gain.exponentialRampToValueAtTime(0.04, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        o.start(t); o.stop(t + 1);
      });
    } catch (e) {}
  }, [enabled]);

  return { click, pour, chime };
}

// ───── Scent reading — generated locally, works on any host ─────────────
const FAMILY_VOICE = {
  'Floral · Heart':  { soul: 'a petal pressed against warm skin', arc: 'flowers opening at the heart' },
  'Wood · Base':     { soul: 'still timber rooms and slow smoke', arc: 'deep woods anchoring the base' },
  'Citrus · Top':    { soul: 'cold light on bitter rind',          arc: 'a bright citrus lift on top' },
  'Gourmand · Base': { soul: 'dusk-warm sweetness on the wrist',   arc: 'a soft gourmand warmth beneath' },
  'Spice · Heart':   { soul: 'a red thread of heat',               arc: 'spice glowing through the heart' },
  'Resin · Base':    { soul: 'resin worn smooth by candlelight',   arc: 'amber resins in the drydown' },
  'Musk · Base':     { soul: 'bare cotton and clean skin',         arc: 'a clean musk veil at the base' },
  'Marine · Top':    { soul: 'brine and sun on shoulders',         arc: 'a mineral marine opening' },
};
const KINSHIP = {
  'Wood · Base':     'in the lineage of grand oriental woods',
  'Floral · Heart':  'with the poise of a classic floral chypre',
  'Citrus · Top':    'with the cool clarity of a sparkling eau',
  'Marine · Top':    'with the cool clarity of a marine eau',
  'Gourmand · Base': 'in the warm school of amber gourmands',
  'Resin · Base':    'in the warm school of resinous ambers',
  'Spice · Heart':   'in the lineage of saffron-laced orientals',
  'Musk · Base':     'in the quiet tradition of skin musks',
};

function composeReading(selected, ml) {
  const ranked = [...selected].sort((a, b) => (ml[b] || 0) - (ml[a] || 0));
  const fams = [];
  for (const id of ranked) {
    const f = byId[id].family;
    if (!fams.includes(f)) fams.push(f);
  }
  const lead = byId[ranked[0]];
  const v1 = FAMILY_VOICE[fams[0]] || FAMILY_VOICE['Musk · Base'];
  const v2 = FAMILY_VOICE[fams[1]] || v1;
  const tops   = ranked.filter(id => /Top/.test(byId[id].family)).map(id => byId[id].name);
  const hearts = ranked.filter(id => /Heart/.test(byId[id].family)).map(id => byId[id].name);
  const bases  = ranked.filter(id => /Base/.test(byId[id].family)).map(id => byId[id].name);
  const arc = [
    tops.length   ? `${tops[0]} opens` : 'a quiet opening',
    hearts.length ? `${hearts[0]} carries the heart` : `${v2.arc}`,
    bases.length  ? `${bases[0]} settles long on skin` : 'a soft trail remains',
  ].join(', then ');
  const kin = KINSHIP[fams[0]] || 'in a lineage entirely its own';
  return `We sense ${v1.soul}, led by ${lead.name.toLowerCase()} — ${fams.length > 1 ? `shadowed by ${v2.soul}` : 'singular and undiluted'}. ${arc[0].toUpperCase()}${arc.slice(1)}. A composition ${kin}.`;
}

// ───── Arabic scent reading (mirrors composeReading) ────────────────────
const FAMILY_VOICE_AR = {
  'Floral · Heart':  { soul: 'بتلة ملموسة على بشرة دافئة',   arc: 'الأزهار تتفتّح في القلب' },
  'Wood · Base':     { soul: 'غرفٌ من خشب ساكن ودخان بطيء',   arc: 'أخشاب عميقة ترسو في القاعدة' },
  'Citrus · Top':    { soul: 'ضوءٌ بارد على قشرة مُرّة',       arc: 'انطلاقة حمضية مشرقة في القمة' },
  'Gourmand · Base': { soul: 'حلاوة دافئة كالغسق على المعصم', arc: 'دفء حلويّ ناعم في الأسفل' },
  'Spice · Heart':   { soul: 'خيطٌ أحمر من الحرارة',          arc: 'توابل تتوهّج عبر القلب' },
  'Resin · Base':    { soul: 'راتنجٌ صقله ضوء الشموع',         arc: 'راتنجات العنبر في القرار' },
  'Musk · Base':     { soul: 'قطنٌ عارٍ وبشرة نظيفة',          arc: 'حجاب مسك نظيف عند القاعدة' },
  'Marine · Top':    { soul: 'ملوحةٌ وشمسٌ على الكتفين',       arc: 'افتتاحية بحرية معدنية' },
};
const KINSHIP_AR = {
  'Wood · Base':     'في سلالة الأخشاب الشرقية الكبرى',
  'Floral · Heart':  'برصانة شيبر زهري كلاسيكي',
  'Citrus · Top':    'بصفاء ماءٍ عطريّ متلألئ',
  'Marine · Top':    'بصفاءٍ بارد لماءٍ بحريّ',
  'Gourmand · Base': 'في مدرسة العنبر الحلويّ الدافئة',
  'Resin · Base':    'في مدرسة العنبر الراتنجيّ الدافئة',
  'Spice · Heart':   'في سلالة الشرقيات المطعّمة بالزعفران',
  'Musk · Base':     'في تقليد مسك البشرة الهادئ',
};

function composeReadingAr(selected, ml) {
  const ranked = [...selected].sort((a, b) => (ml[b] || 0) - (ml[a] || 0));
  const fams = [];
  for (const id of ranked) { const f = byId[id].family; if (!fams.includes(f)) fams.push(f); }
  const lead = byId[ranked[0]];
  const v1 = FAMILY_VOICE_AR[fams[0]] || FAMILY_VOICE_AR['Musk · Base'];
  const v2 = FAMILY_VOICE_AR[fams[1]] || v1;
  const tops   = ranked.filter(id => /Top/.test(byId[id].family)).map(id => byId[id].ar);
  const hearts = ranked.filter(id => /Heart/.test(byId[id].family)).map(id => byId[id].ar);
  const bases  = ranked.filter(id => /Base/.test(byId[id].family)).map(id => byId[id].ar);
  const arc = [
    tops.length   ? `يفتتح ${tops[0]}` : 'افتتاحية هادئة',
    hearts.length ? `يحمل ${hearts[0]} القلب` : v2.arc,
    bases.length  ? `يستقرّ ${bases[0]} طويلاً على البشرة` : 'يبقى أثرٌ ناعم',
  ].join('، ثمّ ');
  const kin = KINSHIP_AR[fams[0]] || 'في سلالةٍ خاصّة به تماماً';
  return `نستشعر ${v1.soul}، يقوده ${lead.ar} — ${fams.length > 1 ? `يظلّله ${v2.soul}` : 'مُفرَدٌ وغير مُخفَّف'}. ${arc}. تركيبةٌ ${kin}.`;
}

// ───── Localisation ─────────────────────────────────────────────────────
const ingName = (ing, lang) => (lang === 'ar' ? ing.ar : ing.name);
const concLabel = (key, lang) => (lang === 'ar' ? CONCENTRATIONS[key].ar : CONCENTRATIONS[key].label);
const moodLabel = (key, lang) => (lang === 'ar' ? MOODS[key].ar : MOODS[key].label);

const TR = {
  en: {
    brandSub: 'Atelier No. 07 · Riyadh',
    live: 'Live Distillation',
    restart: '↺ Restart',
    introEyebrow: 'Atelier · Riyadh · MMXXVI',
    introTitleA: 'The fragrance', introTitleB: 'that is ', introTitleEm: 'only yours', introTitleC: '.',
    introLede: 'Step into the laboratory. Compose a perfume from genuine essential oils, absolutes and CO₂ extracts — measured to the drop, in millilitres — then have it blended, macerated and delivered to your door.',
    introEnter: 'Enter the Atelier',
    introSeductive: 'Begin with “Seductive”',
    statusActive: 'Distillation active',
    oilsWord: 'OILS',
    compEyebrow: 'Composition',
    compTitle: 'The Formula',
    rawMaterials: (n) => `Raw materials · Tap to add (max ${n})`,
    vesselWaits: 'The vessel waits. Choose your first oil above and watch it pour, drop by drop.',
    oilsPoured: 'Oils poured',
    clearBtn: 'Clear',
    balanceBtn: 'Atelier Balance',
    bottleEyebrow: 'Atelier · The Bottle',
    vesselStrength: 'Vessel & Strength',
    bottleSizeLbl: 'Bottle size',
    concentrationLbl: 'Concentration',
    oilBudgetLbl: 'Oil budget',
    alcoholLbl: ALCOHOL_SPEC,
    distilledWater: 'Distilled water',
    maceration: 'Maceration: 3–4 weeks at 18 °C, dark cellar',
    beginMood: 'Begin from a Mood',
    scentReading: 'Scent Reading',
    breathingIn: 'The atelier breathes in…',
    readingBy: '— A reading by the perfumer —',
    readEmpty1: 'Compose a blend, then ask the atelier to read it aloud.',
    readEmpty2: 'Press “Read my scent” below — the atelier will describe what you have made.',
    nameComposition: 'Name your composition',
    namePlaceholder: 'e.g. Nocturne',
    engravedNote: 'This will be engraved on your bottle.',
    reading: 'Reading…',
    readMyScent: 'Read my scent',
    revealSeal: 'Reveal · Seal · Engrave',
    compSigned: 'Composition Signed',
    refine: '← Refine',
    saveOrder: 'Save & Order',
    deliveryStep: 'Delivery · Final step',
    blendedMacerated: 'blended to order, macerated 3–4 weeks',
    ethanolLbl: 'Ethanol 96% (SD 40-B)',
    whoIsItFor: 'Before we send it — who is it for?',
    fullName: 'Full name', cityLbl: 'City', phoneLbl: 'Phone',
    locationLbl: 'Location / address', notesLbl: 'Notes',
    req: ' *',
    namePh: 'e.g. Osama …', cityPh: 'Riyadh', phonePh: '0538930787',
    locationPh: 'District, street, or maps link', notesPh: 'Gift wrap, engraving notes…',
    backBtn: '← Back', sendOrder: 'Send the Order',
    whatsappNote: 'Your order opens in WhatsApp for confirmation',
    orderReceived: 'Order received',
    doneMeta: (c, s, name, city) => `${c} · ${s} ml · for ${name}, ${city}`,
    doneBlend: 'Blended to your formula, macerated 3–4 weeks in a dark cellar, then filtered cold and sealed. We will confirm on WhatsApp.',
    copyDetails: 'Copy order details',
    composeAnother: 'Compose another',
    ml: 'ml',
    // toasts / errors
    tMaxOils: (n) => `${n}-oil maximum — remove one to add another`,
    tSelectOils: 'Select oils before balancing',
    tBalanced: 'Balanced by the atelier — distillation harmonised',
    tComposeFirst: 'Compose a blend first',
    tBlendThin: (v) => `The blend is thin — pour at least ${v} ml of oils`,
    tCopied: 'Order copied to clipboard',
    tCopyFail: 'Could not copy — long-press to select text',
    errName: 'Please enter your name',
    errCity: 'Please enter your city and location',
    langSwitchLabel: 'ع',
  },
  ar: {
    brandSub: 'أتولييه رقم ٠٧ · الرياض',
    live: 'تقطير مباشر',
    restart: '↺ إعادة البدء',
    introEyebrow: 'أتولييه · الرياض · ٢٠٢٦',
    introTitleA: 'العطر', introTitleB: 'الذي يخصّك ', introTitleEm: 'وحدك', introTitleC: '.',
    introLede: 'ادخل المختبر. ركّب عطرك من زيوت عطرية أصيلة، ومطلقات، وخلاصات ثاني أكسيد الكربون — مقاسة بالقطرة، بالمليلتر — ثم يُمزَج وينقع ويُسلَّم إلى بابك.',
    introEnter: 'ادخل الأتولييه',
    introSeductive: 'ابدأ بـ ”الإغراء“',
    statusActive: 'التقطير نشط',
    oilsWord: 'زيوت',
    compEyebrow: 'التركيبة',
    compTitle: 'الصيغة',
    rawMaterials: (n) => `المواد الخام · انقر للإضافة (الحدّ ${n})`,
    vesselWaits: 'القارورة تنتظر. اختر زيتك الأول من الأعلى وشاهده يُسكب، قطرةً بعد قطرة.',
    oilsPoured: 'الزيوت المسكوبة',
    clearBtn: 'مسح',
    balanceBtn: 'موازنة الأتولييه',
    bottleEyebrow: 'الأتولييه · القارورة',
    vesselStrength: 'القارورة والتركيز',
    bottleSizeLbl: 'حجم القارورة',
    concentrationLbl: 'درجة التركيز',
    oilBudgetLbl: 'ميزانية الزيت',
    alcoholLbl: ALCOHOL_SPEC_AR,
    distilledWater: 'ماء مقطّر',
    maceration: 'النقع: ٣–٤ أسابيع عند ١٨°م، في قبوٍ مظلم',
    beginMood: 'ابدأ من مزاج',
    scentReading: 'قراءة العطر',
    breathingIn: 'الأتولييه يتنشّق…',
    readingBy: '— قراءة من العطّار —',
    readEmpty1: 'ركّب مزيجاً، ثم اطلب من الأتولييه أن يقرأه لك.',
    readEmpty2: 'اضغط ”اقرأ عطري“ بالأسفل — وسيصف لك الأتولييه ما صنعت.',
    nameComposition: 'سمِّ تركيبتك',
    namePlaceholder: 'مثال: Nocturne',
    engravedNote: 'سيُنقش هذا على قارورتك.',
    reading: 'يقرأ…',
    readMyScent: 'اقرأ عطري',
    revealSeal: 'اكشف · اختم · انقش',
    compSigned: 'وُقِّعت التركيبة',
    refine: 'تنقيح →',
    saveOrder: 'احفظ واطلب',
    deliveryStep: 'التوصيل · الخطوة الأخيرة',
    blendedMacerated: 'يُمزَج حسب الطلب، ويُنقع ٣–٤ أسابيع',
    ethanolLbl: 'إيثانول ٩٦٪ (SD 40-B)',
    whoIsItFor: 'قبل أن نرسله — لمن هو؟',
    fullName: 'الاسم الكامل', cityLbl: 'المدينة', phoneLbl: 'الجوال',
    locationLbl: 'الموقع أو العنوان', notesLbl: 'ملاحظات',
    req: ' *',
    namePh: 'مثال: أسامة…', cityPh: 'الرياض', phonePh: '05XXXXXXXX',
    locationPh: 'الحيّ، الشارع، أو رابط الخريطة', notesPh: 'تغليف هدية، ملاحظات النقش…',
    backBtn: 'رجوع →', sendOrder: 'أرسل الطلب',
    whatsappNote: 'يُفتح طلبك في واتساب للتأكيد',
    orderReceived: 'تمّ استلام الطلب',
    doneMeta: (c, s, name, city) => `${c} · ${s} مل · لـ ${name}، ${city}`,
    doneBlend: 'يُمزَج وفق صيغتك، ويُنقع ٣–٤ أسابيع في قبوٍ مظلم، ثم يُرشَّح بارداً ويُختَم. سنؤكّد عبر واتساب.',
    copyDetails: 'انسخ تفاصيل الطلب',
    composeAnother: 'ركّب عطراً آخر',
    ml: 'مل',
    // toasts / errors
    tMaxOils: (n) => `الحدّ الأقصى ${n} زيوت — احذف واحداً لإضافة آخر`,
    tSelectOils: 'اختر الزيوت قبل الموازنة',
    tBalanced: 'موازنة من الأتولييه — انسجم التقطير',
    tComposeFirst: 'ركّب مزيجاً أولاً',
    tBlendThin: (v) => `المزيج خفيف — اسكب ${v} مل من الزيوت على الأقل`,
    tCopied: 'تم نسخ الطلب إلى الحافظة',
    tCopyFail: 'تعذّر النسخ — اضغط مطولاً لتحديد النص',
    errName: 'فضلاً اكتب اسمك',
    errCity: 'فضلاً اكتب المدينة والموقع',
    langSwitchLabel: 'EN',
  },
};

// ───── App ──────────────────────────────────────────────────────────────
function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  // Language — Arabic is the original; English is the secondary branch.
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('maison-lang') || 'ar'; } catch (e) { return 'ar'; }
  });
  const L = TR[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try { localStorage.setItem('maison-lang', lang); } catch (e) {}
  }, [lang, dir]);
  const toggleLang = () => { sfx.click(); setLang(p => (p === 'ar' ? 'en' : 'ar')); };

  // stage: 'intro' | 'lab' | 'reveal' | 'order' | 'done'
  const [stage, setStage] = useState('intro');
  const [selected, setSelected] = useState(['bergamot', 'taif_rose', 'amber']);
  const [bottleSize, setBottleSize] = useState(50);
  const [conc, setConc] = useState('edp');
  // ml keyed by ingredient id
  const [ml, setMl] = useState({ bergamot: 1.8, taif_rose: 2.4, amber: 2.6 });
  const [formulaName, setFormulaName] = useState('Nocturne');
  const [aiText, setAiText] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [mood, setMood] = useState(null);
  const [toast, setToast] = useState(null);
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem('maison-formulas') || '[]'); }
    catch (e) { return []; }
  });
  const [orders, setOrders] = useState(() => {
    try { return JSON.parse(localStorage.getItem('maison-orders') || '[]'); }
    catch (e) { return []; }
  });
  const [lastOrder, setLastOrder] = useState(null);
  // order form
  const [custName, setCustName] = useState('');
  const [custCity, setCustCity] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custNotes, setCustNotes] = useState('');
  const [formErr, setFormErr] = useState(null);

  const sfx = useSfx(t.ambientAudio);

  useEffect(() => {
    try { localStorage.setItem('maison-formulas', JSON.stringify(saved)); } catch (e) {}
  }, [saved]);
  useEffect(() => {
    try { localStorage.setItem('maison-orders', JSON.stringify(orders)); } catch (e) {}
  }, [orders]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  // ───── derived quantities (everything in ml) ──────────────────────────
  const oilBudget = useMemo(() => r1(bottleSize * CONCENTRATIONS[conc].oilPct), [bottleSize, conc]);
  const oilsTotal = useMemo(() => r1(selected.reduce((s, id) => s + (ml[id] || 0), 0)), [selected, ml]);
  const waterMl   = useMemo(() => r1(bottleSize * WATER_PCT), [bottleSize]);
  const alcoholMl = useMemo(() => r1(Math.max(0, bottleSize - oilsTotal - waterMl)), [bottleSize, oilsTotal, waterMl]);

  // Bottle visual: in the lab the vessel acts as the blending beaker (oils vs budget);
  // at reveal the alcohol pours in and the bottle is full, the juice lightened.
  const labFill = oilBudget > 0 ? Math.min(100, (oilsTotal / oilBudget) * 100) : 0;
  const stack = useMemo(() => {
    const oils = selected.map(id => ({ color: byId[id].color, pct: ml[id] || 0 }));
    if (stage === 'reveal' || stage === 'order' || stage === 'done') {
      // alcohol dilution lightens the juice
      return [...oils, { color: '#efe7d5', pct: oilsTotal * 0.9 }];
    }
    return oils;
  }, [selected, ml, stage, oilsTotal]);
  const fillPct = (stage === 'reveal' || stage === 'order' || stage === 'done') ? 100 : labFill;

  // ───── handlers ───────────────────────────────────────────────────────
  const toggleIngredient = (id) => {
    sfx.click();
    setMood(null);
    setSelected(prev => {
      if (prev.includes(id)) {
        const next = prev.filter(x => x !== id);
        setMl(p => { const n = { ...p }; delete n[id]; return n; });
        return next;
      }
      if (prev.length >= MAX_OILS) {
        setToast(L.tMaxOils(MAX_OILS));
        return prev;
      }
      setMl(p => {
        const used = prev.reduce((s, x) => s + (p[x] || 0), 0);
        const start = r1(Math.min(oilBudget * 0.2, Math.max(0, oilBudget - used)));
        return { ...p, [id]: start };
      });
      return [...prev, id];
    });
  };

  const setMlFor = (id, v) => {
    setMood(null);
    setMl(p => {
      const others = selected.filter(x => x !== id).reduce((s, x) => s + (p[x] || 0), 0);
      const max = Math.max(0, r1(oilBudget - others));
      const next = Math.min(max, Math.max(0, r1(v)));
      return { ...p, [id]: next };
    });
  };

  // re-scale composition when size / concentration changes
  const rescaleTo = (newBudget) => {
    setMl(p => {
      const total = selected.reduce((s, id) => s + (p[id] || 0), 0);
      if (!total) return p;
      const n = {};
      selected.forEach(id => { n[id] = r1((p[id] || 0) / total * newBudget); });
      return n;
    });
  };
  const changeBottleSize = (size) => {
    sfx.click();
    setBottleSize(size);
    rescaleTo(r1(size * CONCENTRATIONS[conc].oilPct));
  };
  const changeConc = (key) => {
    sfx.click();
    setConc(key);
    rescaleTo(r1(bottleSize * CONCENTRATIONS[key].oilPct));
  };

  const atelierBalance = () => {
    sfx.pour();
    if (selected.length === 0) { setToast(L.tSelectOils); return; }
    const weights = {
      'Citrus · Top': 0.7, 'Marine · Top': 0.7,
      'Floral · Heart': 1.1, 'Spice · Heart': 0.9,
      'Wood · Base': 1.15, 'Resin · Base': 1.0,
      'Gourmand · Base': 0.9, 'Musk · Base': 0.6,
    };
    const w = selected.map(id => weights[byId[id].family] || 1);
    const sum = w.reduce((s, x) => s + x, 0);
    const next = {};
    selected.forEach((id, i) => { next[id] = r1((w[i] / sum) * oilBudget); });
    const diff = r1(oilBudget - selected.reduce((s, id) => s + next[id], 0));
    if (diff && selected[0]) next[selected[0]] = r1(next[selected[0]] + diff);
    setMl(next);
    setToast(L.tBalanced);
  };

  const applyMood = (key) => {
    sfx.click();
    setMood(key);
    const m = MOODS[key];
    if (!m) return;
    const ids = Object.keys(m.mix).slice(0, MAX_OILS);
    const sum = ids.reduce((s, id) => s + m.mix[id], 0);
    const next = {};
    ids.forEach(id => { next[id] = r1(m.mix[id] / sum * oilBudget); });
    setSelected(ids);
    setMl(next);
  };

  const clear = () => {
    sfx.click();
    setSelected([]); setMl({}); setMood(null); setAiText(null);
  };

  // ───── Scent reading (local, no network — works anywhere) ─────────────
  const analyse = () => {
    if (selected.length === 0) { setToast(L.tComposeFirst); return; }
    setAiLoading(true);
    setAiText(null);
    setTimeout(() => {
      setAiText(lang === 'ar' ? composeReadingAr(selected, ml) : composeReading(selected, ml));
      setAiLoading(false);
    }, 1400);
  };

  const beginReveal = () => {
    if (selected.length === 0) { setToast(L.tComposeFirst); return; }
    if (oilsTotal < oilBudget * 0.5) {
      setToast(L.tBlendThin(fmt(oilBudget * 0.5)));
      return;
    }
    sfx.chime();
    setStage('reveal');
  };

  const proceedToOrder = () => {
    sfx.chime();
    const f = {
      id: Date.now(),
      name: formulaName || 'Untitled',
      created: new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }),
      bottleSize, conc,
      concLabel: CONCENTRATIONS[conc].label,
      mix: selected.map(id => ({ id, name: byId[id].name, ar: byId[id].ar, ml: ml[id] || 0 })),
      oilsTotal, alcoholMl, waterMl,
    };
    setSaved(s => [f, ...s].slice(0, 12));
    setFormErr(null);
    setStage('order');
  };

  // ───── order submission ───────────────────────────────────────────────
  const buildOrderText = (order) => {
    const lines = [];
    lines.push('🧴 New bespoke order — Maison Æther');
    lines.push(`Order ref: ${order.ref}`);
    lines.push('');
    lines.push(`Perfume name: ${order.formula.name}`);
    lines.push(`Size: ${order.formula.bottleSize} ml — ${order.formula.concLabel} (${Math.round(CONCENTRATIONS[order.formula.conc].oilPct * 100)}% oils)`);
    lines.push('');
    lines.push('Formula (ml):');
    order.formula.mix.forEach(m => lines.push(`• ${m.name} (${m.ar}): ${fmt(m.ml)} ml`));
    lines.push(`• ${ALCOHOL_SPEC}: ${fmt(order.formula.alcoholMl)} ml`);
    lines.push(`• Distilled water: ${fmt(order.formula.waterMl)} ml`);
    lines.push('');
    lines.push(`Customer name / الاسم: ${order.name}`);
    lines.push(`City / المدينة: ${order.city}`);
    lines.push(`Location / الموقع: ${order.address}`);
    if (order.phone) lines.push(`Phone / الجوال: ${order.phone}`);
    if (order.notes) lines.push(`Notes / ملاحظات: ${order.notes}`);
    return lines.join('\n');
  };

  const submitOrder = () => {
    if (!custName.trim()) { setFormErr(L.errName); return; }
    if (!custCity.trim() || !custAddress.trim()) { setFormErr(L.errCity); return; }
    setFormErr(null);
    sfx.chime();
    const formula = saved[0];
    const order = {
      id: Date.now(),
      ref: 'MÆ-' + String(Date.now()).slice(-6),
      created: new Date().toLocaleString(),
      formula,
      name: custName.trim(),
      city: custCity.trim(),
      address: custAddress.trim(),
      phone: custPhone.trim(),
      notes: custNotes.trim(),
    };
    setOrders(o => [order, ...o].slice(0, 30));
    setLastOrder(order);
    // hand the order to the maison via WhatsApp
    const text = buildOrderText(order);
    const url = `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
    setStage('done');
  };

  const copyOrder = async () => {
    if (!lastOrder) return;
    try {
      await navigator.clipboard.writeText(buildOrderText(lastOrder));
      setToast(L.tCopied);
    } catch (e) {
      setToast(L.tCopyFail);
    }
  };

  // ───── Render ─────────────────────────────────────────────────────────
  const atmosphereBg = {
    midnight:  'radial-gradient(120% 70% at 50% 110%, rgba(201,163,106,.10), transparent 60%), radial-gradient(100% 100% at 50% 50%, #1a1410 0%, #0b0908 70%, #050403 100%)',
    aubergine: 'radial-gradient(120% 70% at 50% 110%, rgba(146,86,150,.14), transparent 60%), radial-gradient(100% 100% at 50% 50%, #1d1320 0%, #0c0710 70%, #050308 100%)',
    sea:       'radial-gradient(120% 70% at 50% 110%, rgba(118,170,180,.14), transparent 60%), radial-gradient(100% 100% at 50% 50%, #0f1518 0%, #07090b 70%, #030506 100%)',
    sand:      'radial-gradient(120% 70% at 50% 110%, rgba(220,180,120,.18), transparent 60%), radial-gradient(100% 100% at 50% 50%, #1c1612 0%, #0e0a07 70%, #050403 100%)',
  };

  return (
    <div className="stage" style={{ background: atmosphereBg[t.atmosphere] || atmosphereBg.midnight }} data-screen-label={`01 ${stage}`}>
      <div className="vignette"></div>
      <div className="spot breathe"></div>
      <div className="floor"></div>
      <Particles enabled={t.showParticles} density={70}/>

      {/* ───── Top bar ───── */}
      <div className="topbar">
        <div className="crest">
          <div className="mark">MAISON <em>Æ</em>THER</div>
          <div className="sub">{L.brandSub}</div>
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <button className="pill lang-btn" onClick={toggleLang} title={lang === 'ar' ? 'English' : 'العربية'} aria-label="Language">
            <svg className="globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="9"/>
              <path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/>
            </svg>
            {L.langSwitchLabel}
          </button>
          <div className="pill"><span className="dot"></span> {L.live}</div>
          {stage !== 'intro' && (
            <button className="pill" style={{ cursor:'pointer' }} onClick={() => { sfx.click(); setStage('intro'); }}>{L.restart}</button>
          )}
        </div>
      </div>

      {/* ───── Toast ───── */}
      {toast && <div className="toast fade">{toast}</div>}

      {/* ───── Intro ───── */}
      {stage === 'intro' && (
        <div className="intro fade">
          <div className="intro-inner">
            <div className="eyebrow fadeUp" style={{ marginBottom: 18 }}>
              <span className="rule"></span>{L.introEyebrow}<span className="rule"></span>
            </div>
            <h1 className="fadeUp" style={{ animationDelay: '.15s' }}>{L.introTitleA}<br/>{L.introTitleB}<em>{L.introTitleEm}</em>{L.introTitleC}</h1>
            <p className="lede fadeUp" style={{ animationDelay: '.45s' }}>
              {L.introLede}
            </p>
            <div className="row fadeUp" style={{ animationDelay: '.7s' }}>
              <button className="btn primary" onClick={() => { sfx.click(); setStage('lab'); }}>{L.introEnter}</button>
              <button className="btn ghost" onClick={() => { sfx.click(); applyMood('seductive'); setStage('lab'); }}>{L.introSeductive}</button>
            </div>
          </div>
        </div>
      )}

      {/* ───── Lab / Reveal scene ───── */}
      {(stage === 'lab' || stage === 'reveal') && (
        <>
          <div className={`scene ${stage === 'reveal' ? 'dim' : ''}`}>
            <div className="bottle-stage fade">
              <Bottle
                stack={stack}
                fillPct={fillPct}
                accent={t.metal}
                shape={t.bottleShape}
                engrave={stage === 'reveal' ? formulaName : ''}
                capOpen={stage === 'lab'}
                revealMode={stage === 'reveal'}
              />
            </div>

            <div className="ticks left" style={{ left: 32 }}>
              <div className="lbl">N. 07</div>
              <i></i><i></i><i></i><i></i><i></i><i></i>
            </div>
            <div className="ticks right" style={{ right: 32 }}>
              <div className="lbl">{bottleSize} ML</div>
              <i></i><i></i><i></i><i></i><i></i><i></i>
            </div>
          </div>

          {/* Bottom-left status */}
          <div className="statusline">
            <span className="live micro">{L.statusActive}</span>
            <span className="micro">·</span>
            <span className="micro">{selected.length} {L.oilsWord}</span>
            <span className="micro">·</span>
            <span className="micro" dir="ltr">{fmt(oilsTotal)} / {fmt(oilBudget)} ML</span>
          </div>

          {/* Bottom-right readout */}
          <div className="readout">
            <div>
              <div className="lbl" style={{ marginBottom: 4 }}>{L.oilsPoured}</div>
              <div className="num" dir="ltr">{fmt(oilsTotal)}<span style={{ fontSize:20, color:'var(--ink-faint)'}}> {L.ml}</span></div>
              <div className="lbl">{L.bottleSizeLbl}: {bottleSize} {L.ml} · {CONCENTRATIONS[conc].short}</div>
            </div>
          </div>
        </>
      )}

      {/* ───── Lab rails ───── */}
      {stage === 'lab' && (
        <>
          <LeftRail
            lang={lang} L={L}
            selected={selected}
            ml={ml}
            oilBudget={oilBudget}
            setMlFor={setMlFor}
            toggleIngredient={toggleIngredient}
            atelierBalance={atelierBalance}
            clear={clear}
            oilsTotal={oilsTotal}
          />

          <RightRail
            lang={lang} L={L}
            mood={mood}
            applyMood={applyMood}
            aiText={aiText}
            aiLoading={aiLoading}
            selected={selected}
            formulaName={formulaName}
            setFormulaName={setFormulaName}
            bottleSize={bottleSize}
            changeBottleSize={changeBottleSize}
            conc={conc}
            changeConc={changeConc}
            alcoholMl={alcoholMl}
            waterMl={waterMl}
            oilBudget={oilBudget}
          />

          <div className="bottom-rail">
            <button className="btn ghost" onClick={() => { sfx.click(); analyse(); }} disabled={aiLoading}>
              {aiLoading ? L.reading : L.readMyScent}
            </button>
            <button className="btn primary" onClick={beginReveal}>{L.revealSeal}</button>
          </div>
        </>
      )}

      {/* ───── Reveal ───── */}
      {stage === 'reveal' && (
        <div className="reveal-title fade" style={{ animationDelay: '1.2s' }}>
          <div className="eyebrow"><span className="rule"></span>{L.compSigned}<span className="rule"></span></div>
          <div className="name" style={{ marginTop: 18 }}><em>{formulaName || L.namePlaceholder}</em></div>
          <div className="meta">
            <span className="micro">
              {concLabel(conc, lang)} · {bottleSize} {L.ml} · {selected.map(id => ingName(byId[id], lang)).join(' · ')}
            </span>
          </div>
          <div style={{ marginTop: 28, display:'flex', gap:10, justifyContent:'center' }}>
            <button className="btn ghost" onClick={() => { sfx.click(); setStage('lab'); }}>{L.refine}</button>
            <button className="btn primary" onClick={proceedToOrder}>{L.saveOrder}</button>
          </div>
        </div>
      )}

      {/* ───── Order form ───── */}
      {stage === 'order' && (
        <OrderScreen
          lang={lang} L={L}
          formula={saved[0]}
          custName={custName} setCustName={setCustName}
          custCity={custCity} setCustCity={setCustCity}
          custAddress={custAddress} setCustAddress={setCustAddress}
          custPhone={custPhone} setCustPhone={setCustPhone}
          custNotes={custNotes} setCustNotes={setCustNotes}
          formErr={formErr}
          onBack={() => { sfx.click(); setStage('reveal'); }}
          onSubmit={submitOrder}
        />
      )}

      {/* ───── Done ───── */}
      {stage === 'done' && lastOrder && (
        <DoneScreen
          lang={lang} L={L}
          order={lastOrder}
          copyOrder={copyOrder}
          onNew={() => { sfx.click(); clear(); setStage('lab'); }}
        />
      )}

      {/* ───── Tweaks ───── */}
      <TweaksPanel>
        <TweakSection label="Vessel" />
        <TweakRadio  label="Bottle shape" value={t.bottleShape}
                     options={[
                       { value: 'monolith', label: 'Monolith' },
                       { value: 'flacon', label: 'Flacon' },
                       { value: 'orb', label: 'Orb' },
                     ]}
                     onChange={(v) => setTweak('bottleShape', v)} />
        <TweakRadio  label="Metal" value={t.metal}
                     options={[
                       { value: 'champagne', label: 'Champagne' },
                       { value: 'platinum', label: 'Platinum' },
                       { value: 'copper', label: 'Copper' },
                     ]}
                     onChange={(v) => setTweak('metal', v)} />
        <TweakSection label="Atmosphere" />
        <TweakSelect label="Mood lighting" value={t.atmosphere}
                     options={[
                       { value: 'midnight',  label: 'Midnight' },
                       { value: 'aubergine', label: 'Aubergine' },
                       { value: 'sea',       label: 'Marine' },
                       { value: 'sand',      label: 'Sandstorm' },
                     ]}
                     onChange={(v) => setTweak('atmosphere', v)} />
        <TweakToggle label="Floating particles" value={t.showParticles}
                     onChange={(v) => setTweak('showParticles', v)} />
        <TweakToggle label="Ambient sound" value={t.ambientAudio}
                     onChange={(v) => setTweak('ambientAudio', v)} />
      </TweaksPanel>
    </div>
  );
}

// ───── Left rail — the formula in millilitres ───────────────────────────
function LeftRail({ lang, L, selected, ml, oilBudget, setMlFor, toggleIngredient, atelierBalance, clear, oilsTotal }) {
  return (
    <div className="rail left glass panel-pad fadeUp">
      <div className="eyebrow">{L.compEyebrow}</div>
      <div className="display" style={{ fontSize: 28, marginTop: 4, marginBottom: 14 }}>{L.compTitle}</div>

      <div className="micro" style={{ marginBottom: 8 }}>{L.rawMaterials(MAX_OILS)}</div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom: 16 }}>
        {INGREDIENTS.map(ing => (
          <button
            key={ing.id}
            className={`chip ${selected.includes(ing.id) ? 'on' : ''}`}
            title={`${ing.botanical} — ${ing.method} — ${ing.origin}`}
            onClick={() => toggleIngredient(ing.id)}
          >
            <span className="swatch" style={{ background: ing.color }}></span>
            {ingName(ing, lang)}
          </button>
        ))}
      </div>

      {selected.length === 0 ? (
        <div className="ai-readout" style={{ fontSize:16, color:'var(--ink-dim)', padding:'8px 2px 12px' }}>
          {L.vesselWaits}
        </div>
      ) : (
        <div>
          {selected.map(id => {
            const ing = byId[id];
            const v = ml[id] || 0;
            const pctOfBudget = oilBudget > 0 ? (v / oilBudget) * 100 : 0;
            return (
              <div className="slider-row" key={id}>
                <div className="name">
                  <span className="swatch" style={{ background: ing.color }}></span>
                  {ingName(ing, lang)}
                </div>
                <div className="pct" dir="ltr">{fmt(v)} {L.ml}</div>
                <input
                  type="range" min="0" max={oilBudget} step="0.1" value={v}
                  dir="ltr"
                  style={{ '--pct': pctOfBudget + '%' }}
                  onChange={e => setMlFor(id, +e.target.value)}
                />
                <div className="micro" style={{ gridColumn: '1 / -1', marginTop: -4, color:'var(--ink-faint)' }}>
                  {ing.botanical} · {ing.method} · {ing.origin}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--hair)' }}>
        <div>
          <div className="micro">{L.oilsPoured}</div>
          <div className="display" style={{ fontSize: 26 }} dir="ltr">
            {fmt(oilsTotal)}<span style={{ fontSize:13, color:'var(--ink-faint)', marginLeft:4 }}>/ {fmt(oilBudget)} {L.ml}</span>
          </div>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn ghost" style={{ padding:'10px 14px' }} onClick={clear}>{L.clearBtn}</button>
          <button className="btn" style={{ padding:'10px 14px' }} onClick={atelierBalance}>{L.balanceBtn}</button>
        </div>
      </div>
    </div>
  );
}

// ───── Right rail — vessel, strength, reading, name ─────────────────────
function RightRail({ lang, L, mood, applyMood, aiText, aiLoading, selected, formulaName, setFormulaName,
                     bottleSize, changeBottleSize, conc, changeConc, alcoholMl, waterMl, oilBudget }) {
  return (
    <div className="rail right glass panel-pad fadeUp" style={{ animationDelay: '.1s' }}>
      <div className="eyebrow">{L.bottleEyebrow}</div>
      <div className="display" style={{ fontSize: 28, marginTop: 4, marginBottom: 14 }}>{L.vesselStrength}</div>

      {/* Bottle size */}
      <div className="micro" style={{ marginBottom: 8 }}>{L.bottleSizeLbl}</div>
      <div className="moods" style={{ marginBottom: 14 }}>
        {BOTTLE_SIZES.map(s => (
          <button key={s} className={`mood ${bottleSize === s ? 'on' : ''}`} onClick={() => changeBottleSize(s)}>
            {s} {L.ml}
          </button>
        ))}
      </div>

      {/* Concentration */}
      <div className="micro" style={{ marginBottom: 8 }}>{L.concentrationLbl}</div>
      <div className="moods" style={{ marginBottom: 12 }}>
        {Object.entries(CONCENTRATIONS).map(([k, c]) => (
          <button key={k} className={`mood ${conc === k ? 'on' : ''}`} onClick={() => changeConc(k)}>
            {c.short} · <span dir="ltr">{fmt(bottleSize * c.oilPct)} {L.ml}</span>
          </button>
        ))}
      </div>

      {/* Base solvents — the real chemistry */}
      <div className="micro" style={{ lineHeight: 1.7, color: 'var(--ink-faint)', marginBottom: 14, letterSpacing: '.1em' }}>
        {L.oilBudgetLbl}: <span dir="ltr">{fmt(oilBudget)} {L.ml}</span><br/>
        {L.alcoholLbl}: <span style={{ color:'var(--ink-dim)' }} dir="ltr">{fmt(alcoholMl)} {L.ml}</span><br/>
        {L.distilledWater}: <span style={{ color:'var(--ink-dim)' }} dir="ltr">{fmt(waterMl)} {L.ml}</span><br/>
        {L.maceration}
      </div>

      {/* Moods */}
      <div className="micro" style={{ marginBottom: 8 }}>{L.beginMood}</div>
      <div className="moods" style={{ marginBottom: 14 }}>
        {Object.entries(MOODS).map(([k, m]) => (
          <button key={k} className={`mood ${mood === k ? 'on' : ''}`} onClick={() => applyMood(k)}>
            {moodLabel(k, lang)}
          </button>
        ))}
      </div>

      {/* Scent reading */}
      <div className="micro" style={{ marginBottom: 8 }}>{L.scentReading}</div>
      <div style={{ minHeight: 84, padding:'2px 0 4px' }}>
        {aiLoading ? (
          <div className="ai-readout" style={{ fontSize: 16 }}>
            <span className="dots"><span></span><span></span><span></span></span> {L.breathingIn}
          </div>
        ) : aiText ? (
          <div className="ai-readout" style={{ fontSize: 16 }}>
            <span className="accent" style={{ display:'block', marginBottom:6 }}>{L.readingBy}</span>
            {aiText}
          </div>
        ) : (
          <div className="ai-readout" style={{ color:'var(--ink-dim)', fontSize: 16 }}>
            {selected.length === 0 ? L.readEmpty1 : L.readEmpty2}
          </div>
        )}
      </div>

      {/* Formula name */}
      <div style={{ marginTop: 10, paddingTop: 12, borderTop: '1px solid var(--hair)' }}>
        <div className="micro" style={{ marginBottom: 8 }}>{L.nameComposition}</div>
        <input
          type="text"
          value={formulaName}
          onChange={e => setFormulaName(e.target.value.slice(0, 24))}
          placeholder={L.namePlaceholder}
          style={{
            width:'100%', background:'transparent', border:'none', borderBottom:'1px solid var(--hair-strong)',
            color:'var(--ink)', fontFamily:'var(--serif)', fontStyle:'italic', fontSize: 22, padding:'6px 0', outline:'none',
            letterSpacing:'.02em',
          }}
        />
        <div className="micro" style={{ marginTop: 6, color:'var(--ink-faint)' }}>{L.engravedNote}</div>
      </div>
    </div>
  );
}

// ───── Order screen — name & location before sending ────────────────────
function OrderScreen({ lang, L, formula, custName, setCustName, custCity, setCustCity,
                       custAddress, setCustAddress, custPhone, setCustPhone,
                       custNotes, setCustNotes, formErr, onBack, onSubmit }) {
  if (!formula) return null;
  return (
    <div className="fade" style={{ position:'absolute', inset:0, display:'grid', placeItems:'center', zIndex: 25, overflowY:'auto', padding:'90px 16px 40px' }}>
      <div className="saved-card glass" style={{ width: 620 }}>
        <div className="eyebrow">{L.deliveryStep}</div>
        <div className="display" style={{ fontSize: 44, marginTop: 6, lineHeight: 1 }}>
          <em style={{ color:'var(--accent-2)', fontStyle:'italic' }}>{formula.name}</em>
        </div>
        <div className="micro" style={{ marginTop: 8 }}>
          {concLabel(formula.conc, lang)} · {formula.bottleSize} {L.ml} · {L.blendedMacerated}
        </div>

        {/* Formula summary in ml */}
        <div className="saved-grid" style={{ marginTop: 16 }}>
          {formula.mix.map(m => (
            <React.Fragment key={m.id}>
              <div className="k">{lang === 'ar' ? m.ar : m.name}</div>
              <div className="v">{fmt(m.ml)} {L.ml}</div>
            </React.Fragment>
          ))}
          <div className="k">{L.ethanolLbl}</div>
          <div className="v">{fmt(formula.alcoholMl)} {L.ml}</div>
          <div className="k">{L.distilledWater}</div>
          <div className="v">{fmt(formula.waterMl)} {L.ml}</div>
        </div>

        {/* Customer details */}
        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--hair)' }}>
          <div className="micro" style={{ marginBottom: 12 }}>{L.whoIsItFor}</div>

          <div className="order-field">
            <label className="micro">{L.fullName}{L.req}</label>
            <input type="text" value={custName} onChange={e => setCustName(e.target.value)} placeholder={L.namePh} />
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap: 14 }}>
            <div className="order-field">
              <label className="micro">{L.cityLbl}{L.req}</label>
              <input type="text" value={custCity} onChange={e => setCustCity(e.target.value)} placeholder={L.cityPh} />
            </div>
            <div className="order-field">
              <label className="micro">{L.phoneLbl}</label>
              <input type="tel" value={custPhone} onChange={e => setCustPhone(e.target.value)} placeholder={L.phonePh} dir="ltr" />
            </div>
          </div>
          <div className="order-field">
            <label className="micro">{L.locationLbl}{L.req}</label>
            <input type="text" value={custAddress} onChange={e => setCustAddress(e.target.value)} placeholder={L.locationPh} />
          </div>
          <div className="order-field">
            <label className="micro">{L.notesLbl}</label>
            <input type="text" value={custNotes} onChange={e => setCustNotes(e.target.value)} placeholder={L.notesPh} />
          </div>

          {formErr && (
            <div className="micro" style={{ color: '#e6a0a0', marginTop: 4, letterSpacing: '.08em' }}>{formErr}</div>
          )}
        </div>

        <div style={{ display:'flex', gap:10, marginTop: 22, justifyContent:'flex-end' }}>
          <button className="btn ghost" onClick={onBack}>{L.backBtn}</button>
          <button className="btn primary" onClick={onSubmit}>{L.sendOrder}</button>
        </div>
        <div className="micro" style={{ marginTop: 12, color:'var(--ink-faint)', textAlign:'end' }}>
          {L.whatsappNote}
        </div>
      </div>
    </div>
  );
}

// ───── Done screen ───────────────────────────────────────────────────────
function DoneScreen({ lang, L, order, copyOrder, onNew }) {
  const f = order.formula;
  return (
    <div className="fade" style={{ position:'absolute', inset:0, display:'grid', placeItems:'center', zIndex: 25, overflowY:'auto', padding:'90px 16px 40px' }}>
      <div className="saved-card glass">
        <div className="eyebrow">{L.orderReceived} · {order.ref}</div>
        <div className="display" style={{ fontSize: 52, marginTop: 6, lineHeight: 1 }}>
          <em style={{ color:'var(--accent-2)', fontStyle:'italic' }}>{f.name}</em>
        </div>
        <div className="micro" style={{ marginTop: 10, lineHeight: 1.8 }}>
          {L.doneMeta(concLabel(f.conc, lang), f.bottleSize, order.name, order.city)}<br/>
          {L.doneBlend}
        </div>

        <div className="saved-grid" style={{ marginTop: 18 }}>
          {f.mix.map(m => (
            <React.Fragment key={m.id}>
              <div className="k">{lang === 'ar' ? m.ar : m.name}</div>
              <div className="v">{fmt(m.ml)} {L.ml}</div>
            </React.Fragment>
          ))}
          <div className="k">{L.ethanolLbl}</div>
          <div className="v">{fmt(f.alcoholMl)} {L.ml}</div>
          <div className="k">{L.distilledWater}</div>
          <div className="v">{fmt(f.waterMl)} {L.ml}</div>
        </div>

        <div style={{ display:'flex', gap:10, marginTop: 24, justifyContent:'flex-end' }}>
          <button className="btn ghost" onClick={copyOrder}>{L.copyDetails}</button>
          <button className="btn primary" onClick={onNew}>{L.composeAnother}</button>
        </div>
      </div>
    </div>
  );
}

// ───── Mount ───────────────────────────────────────────────────────────
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
