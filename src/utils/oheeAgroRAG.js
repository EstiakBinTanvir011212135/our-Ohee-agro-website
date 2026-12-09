import {
  CATTLE_CATALOG,
  FARM_CONTACT,
  LIVESTOCK_CATEGORY_META,
  OTHER_LIVESTOCK_CATALOG,
} from '../data/farmData';
import {
  INITIAL_CONTEST_CONFIG,
  INITIAL_SITE_CONFIG,
  getInitialCattleCatalog,
  getInitialOtherLivestockCatalog,
  normalizeSiteConfig,
} from '../context/storeHelpers';
import { calculateQurbaniBreakdown } from './qurbaniCalculator';
import { buildAnimalDeepLinkUrl, isWeightHiddenForAnimal, normalizeAnimalTag } from './viralContestHelpers';

/**
 * Verified Static & Policy Knowledge Base for Ohee Agro.
 * Used as the grounded backbone so any AI assistant strictly cites real farm facts
 * and never invents contacts, locations, or services.
 */
export const OHEE_AGRO_KNOWLEDGE_BASE = {
  farmName: {
    en: 'Ohee Agro',
    bn: 'ওহি অ্যাগ্রো',
  },
  location: {
    en: 'Ohee Agro Farm, Tarakandi (Near Jamuna Fertilizer), Sarishabari, Jamalpur-2052, Bangladesh',
    bn: 'ওহি অ্যাগ্রো ফার্ম, তারাকান্দি (যমুনা সার কারখানা সংলগ্ন), সরিষাবাড়ী, জামালপুর-২০৫২, বাংলাদেশ',
    shortEn: 'Tarakandi, Jamalpur',
    shortBn: 'তারাকান্দি, জামালপুর',
  },
  officialContacts: {
    displayPhone: '+880 1727-507778',
    displayPhoneBn: '+৮৮০ ১৭২৭-৫০৭৭৭৮',
    telLink: FARM_CONTACT.phoneHref,
    whatsappNumber: FARM_CONTACT.whatsappNumber,
    whatsappUrl: FARM_CONTACT.whatsappUrl,
    email: 'binohee0@gmail.com',
    mailtoLink: FARM_CONTACT.emailHref,
    facebookPage: FARM_CONTACT.facebookUrl,
    messengerUrl: FARM_CONTACT.messengerUrl,
    visitingHours: {
      en: 'Open Daily: 8:00 AM – 7:00 PM',
      bn: 'প্রতিদিন সকাল ৮:০০টা – সন্ধ্যা ৭:০০টা',
    },
  },
  services: [
    {
      id: 'natural-feed',
      en: '100% natural grass & organic feed-raised Qurbani livestock (zero steroids or harmful hormones)',
      bn: '১০০% প্রাকৃতিক ঘাস, নিজস্ব দানাদার খাদ্য ও স্টেরয়েড-মুক্ত কোরবানির পশু লালন-পালন',
    },
    {
      id: 'health-passport',
      en: 'Digital Health Passport with FMD/PPR vaccination history and registered veterinarian verification',
      bn: 'এফএমডি ও পিপিআর টিকাদান ইতিহাস ও ভেটেরিনারি সনদসহ ডিজিটাল হেলথ পাসপোর্ট',
    },
    {
      id: 'live-video-inspection',
      en: 'Live video call inspection directly from the farm shed and digital scale demonstration',
      bn: 'খামার থেকে সরাসরি লাইভ ভিডিও কলে পশু ও ডিজিটাল স্কেলের ওজন পর্যবেক্ষণ',
    },
    {
      id: 'digital-scale',
      en: 'Transparent calibrated digital scale live-weight verification and fixed transparent pricing',
      bn: 'ডিজিটাল স্কেলে স্বচ্ছ লাইভ ওজন পরিমাপ ও নির্ধারিত মূল্য নির্ধারণ',
    },
    {
      id: 'free-care-delivery',
      en: 'Complimentary farm care until Eid-ul-Adha and direct doorstep home delivery from Tarakandi, Jamalpur',
      bn: 'ঈদ পর্যন্ত ফ্রি খামার তত্ত্বাবধান ও তারাকান্দি, জামালপুর থেকে সরাসরি হোম ডেলিভারি',
    },
  ],
  websiteFeatures: [
    {
      id: 'meat-calculator',
      en: 'Meat & Share Calculator (মাংস ও ভাগ ক্যালকুলেটর): Calculates expected pure meat (55–60% yield), 7-share cost split, and Sunnah 3-way distribution',
      bn: 'মাংস ও ভাগ ক্যালকুলেটর: সম্ভাব্য খাঁটি মাংস (৫৫–৬০% ফলন), ৭-ভাগার খরচ এবং সুন্নাহ অনুযায়ী ৩-ভাগ হিসাব',
    },
    {
      id: 'weight-contest',
      en: 'Guess-the-Weight Contest: Guess the featured animal’s live weight to win a VIP Farm Tour & ৳15,000 Qurbani Gift Voucher',
      bn: 'ওজন অনুমান প্রতিযোগিতা: নির্ধারিত পশুর সঠিক লাইভ ওজন অনুমান করে ভিআইপি ফার্ম ভিজিট ও ৳১৫,০০০ কোরবানি ভাউচার জয়ের সুযোগ',
    },
    {
      id: 'qr-digital-tag',
      en: 'QR Digital Tag Lookup: Scan or open ?animal=TAG_ID (e.g., ?animal=OA-101) to view full animal specs and Health Passport',
      bn: 'কিউআর ডিজিটাল ট্যাগ লুকআপ: স্ক্যান বা ?animal=OA-101 লিংকের মাধ্যমে পশুর সম্পূর্ণ তথ্য ও হেলথ পাসপোর্ট দেখা',
    },
  ],
};

// Bangla-to-English digit map for normalizing numerical queries
const BANGLA_DIGIT_MAP = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

// Multilingual synonyms for species matching
const SPECIES_KEYWORDS = {
  cattle: [
    'cattle',
    'bull',
    'cow',
    'ox',
    'oxen',
    'beef',
    'goru',
    'garu',
    'shar',
    'shaar',
    'bolod',
    'গরু',
    'ষাঁড়',
    'ষাড়',
    'বলদ',
    'গাই',
    'বাছুর',
  ],
  goat: [
    'goat',
    'buck',
    'khasi',
    'chagol',
    'chhagol',
    'khashi',
    'black bengal',
    'totapuri',
    'jamunapari',
    'ছাগল',
    'খাসি',
    'ব্ল্যাক বেঙ্গল',
    'তোতাপুরি',
    'যমুনাপারি',
  ],
  dumba: [
    'dumba',
    'fat-tailed',
    'turkish dumba',
    'pakistani dumba',
    'sheep',
    'দুম্বা',
    'তুর্কি দুম্বা',
    'পাকিস্তানি দুম্বা',
  ],
  buffalo: ['buffalo', 'buffaloes', 'murrah', 'mohish', 'mahish', 'মহিষ', 'মুররাহ'],
  camel: ['camel', 'camels', 'rajasthani', 'sindhi', 'ut', 'oot', 'উট'],
  garol: ['garol', 'garol sheep', 'meherpur', 'গারল', 'গাড়ল', 'মেহেরপুর', 'ভেড়া', 'vera'],
};

// Multilingual synonyms for cattle/livestock breeds
const BREED_KEYWORDS = {
  deshi: ['deshi', 'desi', 'native', 'local', 'দেশি'],
  sahiwal: ['sahiwal', 'shahiwal', 'শাহীওয়াল', 'শাহিওয়াল'],
  friesian: ['friesian', 'holstein', 'frizian', 'ফ্রিজিয়ান', 'হোলস্টেইন'],
  cross: ['cross', 'hybrid', 'crossbreed', 'ক্রস'],
  'black bengal': ['black bengal', 'ব্ল্যাক বেঙ্গল'],
  totapuri: ['totapuri', 'তোতাপুরি'],
  jamunapari: ['jamunapari', 'যমুনাপারি'],
  turkish: ['turkish', 'তুর্কি'],
  pakistani: ['pakistani', 'পাকিস্তানি'],
  murrah: ['murrah', 'মুররাহ'],
  rajasthani: ['rajasthani', 'রাজস্থানী'],
  sindhi: ['sindhi', 'সিন্ধি'],
  meherpur: ['meherpur', 'মেহেরপুর', 'মেহেরপুরি'],
};

// Multilingual synonyms for coat color matching
const COLOR_KEYWORDS = [
  { key: 'red', terms: ['red', 'lal', 'crimson', 'mahogany', 'লাল', 'লালচে'] },
  { key: 'brown', terms: ['brown', 'chestnut', 'badami', 'fawn', 'বাদামি', 'বাদামী'] },
  { key: 'black-white', terms: ['black & white', 'black and white', 'sada kalo', 'sada-kalo', 'piebald', 'spotted', 'সাদা-কালো', 'সাদা কালো', 'সাদা ও কালো', 'ছোপ'] },
  { key: 'black', terms: ['black', 'kalo', 'jet black', 'কালো', 'কুচকুচে'] },
  { key: 'white', terms: ['white', 'sada', 'ivory', 'cream', 'সাদা'] },
  { key: 'golden', terms: ['golden', 'gold', 'sonali', 'sand', 'সোনালি', 'বালু'] },
  { key: 'ash', terms: ['ash', 'grey', 'gray', 'dhushor', 'ধূসর'] },
];

/**
 * Convert Bangla numerals in any query string to ASCII digits for reliable parsing.
 * @param {string} text
 * @returns {string}
 */
export function normalizeDigits(text) {
  return String(text || '').replace(/[০-৯]/g, (ch) => BANGLA_DIGIT_MAP[ch] || ch);
}

/**
 * Normalize raw livestock/cattle status into canonical `'Available' | 'Booked' | 'Sold'`.
 * @param {any} record
 * @returns {'Available' | 'Booked' | 'Sold'}
 */
function resolveCanonicalStatus(record) {
  const rawStatus = String(record?.status || '').trim().toLowerCase();
  if (rawStatus === 'sold') return 'Sold';
  if (rawStatus === 'booked') return 'Booked';
  if (rawStatus === 'available') return 'Available';
  return record?.available === false ? 'Booked' : 'Available';
}

/**
 * Parse weight filters (in kg) from natural Bangla, Banglish, or English queries.
 * Supports ranges ("300-450 kg", "300 থেকে 500 কেজি") and bounds ("under 350 kg", "450 kg er beshi").
 * @param {string} normalizedQuery
 * @returns {{ minKg: number | null, maxKg: number | null } | null}
 */
function extractWeightFilter(normalizedQuery) {
  const rangeMatch = normalizedQuery.match(
    /(\d+(?:\.\d+)?)\s*(?:-|to|thake|theke|থেকে)\s*(\d+(?:\.\d+)?)\s*(?:kg|কেজি|kilo)/i
  );
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    return { minKg: Math.min(a, b), maxKg: Math.max(a, b) };
  }

  const singleMatches = [...normalizedQuery.matchAll(/(\d+(?:\.\d+)?)\s*(?:kg|কেজি|kilo)/gi)];
  if (singleMatches.length === 0) {
    if (/(heavy|big|giant|large|বড়|ভারী|সবচেয়ে বড়)/i.test(normalizedQuery)) {
      return { minKg: 400, maxKg: null };
    }
    return null;
  }

  const val = Number(singleMatches[0][1]);
  if (/(under|below|less|kom|niche|নিচে|কম|মধ্যে|within|max)/i.test(normalizedQuery)) {
    return { minKg: null, maxKg: val };
  }
  if (/(above|over|plus|more|beshi|upore|উপরে|বেশি|min|\+)/i.test(normalizedQuery)) {
    return { minKg: val, maxKg: null };
  }
  // Approximate window (+/- 20%) around requested weight
  return { minKg: Math.max(0, Math.round(val * 0.8)), maxKg: Math.round(val * 1.2) };
}

/**
 * Convert a parsed number + unit ("lakh", "lac", "লাখ", "k", "hajar", "হাজার") into BDT.
 * @param {number} num
 * @param {string} unit
 * @returns {number}
 */
function scalePriceUnit(num, unit = '') {
  const u = unit.trim().toLowerCase();
  if (/^(lakh|lac|লাখ|লক্ষ)$/.test(u)) return Math.round(num * 100000);
  if (/^(k|thousand|hajar|hazar|হাজার)$/.test(u)) return Math.round(num * 1000);
  // If user writes a small number alongside budget words (e.g. "2 er niche" implied lakh if < 50)
  return Math.round(num);
}

/**
 * Parse budget/price filters (in BDT) from Bangla, Banglish, or English queries.
 * Examples: "2 lakh er niche", "১.৫ থেকে ২.৫ লাখ", "under 200000", "50k er moddhe".
 * @param {string} normalizedQuery
 * @returns {{ minBdt: number | null, maxBdt: number | null } | null}
 */
function extractBudgetFilter(normalizedQuery) {
  const clean = normalizedQuery.replace(/,/g, '');

  const rangeMatch = clean.match(
    /(?:৳|tk|bdt|টাকা)?\s*(\d+(?:\.\d+)?)\s*(lakh|lac|লাখ|লক্ষ|k|thousand|hajar|hazar|হাজার)?\s*(?:-|to|thake|theke|থেকে)\s*(?:৳|tk|bdt|টাকা)?\s*(\d+(?:\.\d+)?)\s*(lakh|lac|লাখ|লক্ষ|k|thousand|hajar|hazar|হাজার)?/i
  );
  if (rangeMatch && (rangeMatch[2] || rangeMatch[4] || /(tk|bdt|taka|টাকা|দাম|বাজেট|budget|price)/i.test(clean))) {
    const unitFallback = rangeMatch[4] || rangeMatch[2] || '';
    const minVal = scalePriceUnit(Number(rangeMatch[1]), rangeMatch[2] || unitFallback);
    const maxVal = scalePriceUnit(Number(rangeMatch[3]), rangeMatch[4] || unitFallback);
    if (minVal >= 1000 && maxVal >= 1000) {
      return { minBdt: Math.min(minVal, maxVal), maxBdt: Math.max(minVal, maxVal) };
    }
  }

  const pricePattern =
    /(?:৳|tk|bdt|টাকা)?\s*(\d+(?:\.\d+)?)\s*(lakh|lac|লাখ|লক্ষ|k|thousand|hajar|hazar|হাজার)\b|(?:৳|tk|bdt)\s*(\d{4,7})|\b(\d{4,7})\s*(?:tk|bdt|taka|টাকা)/gi;
  const matches = [...clean.matchAll(pricePattern)];
  if (matches.length === 0) {
    return null;
  }

  const first = matches[0];
  const amount = first[1]
    ? scalePriceUnit(Number(first[1]), first[2])
    : Number(first[3] || first[4]);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  if (/(under|below|less|within|kom|niche|moddhe|নিচে|কম|মধ্যে|বাজেট|budget|max)/i.test(clean)) {
    return { minBdt: null, maxBdt: amount };
  }
  if (/(above|over|more|beshi|upore|উপরে|বেশি|min|\+)/i.test(clean)) {
    return { minBdt: amount, maxBdt: null };
  }
  // Approximate window (+/- 20%) around target price
  return {
    minBdt: Math.round(amount * 0.8),
    maxBdt: Math.round(amount * 1.2),
  };
}

/**
 * Unify cattle and other livestock records into a consistent, grounded RAG schema.
 * Masks live weight and estimated meat automatically if the animal is the active
 * Guess-the-Weight contest animal and weight masking is enabled.
 * @param {any} raw
 * @param {'cattle' | 'livestock'} kind
 * @param {any} contestConfig
 * @returns {any}
 */
function normalizeAnimalForRAG(raw, kind, contestConfig) {
  const isCattle = kind === 'cattle';
  const tagId = normalizeAnimalTag(raw?.tagId || raw?.tag || raw?.rawTag);
  const categoryKey = isCattle ? 'cattle' : raw?.category || 'goat';
  const categoryMeta = LIVESTOCK_CATEGORY_META[categoryKey];

  const nameBn = raw?.name?.bn || raw?.name_bn || '';
  const nameEn = raw?.name?.en || raw?.name_en || nameBn;
  const breedBn = raw?.breed?.bn || raw?.breed_bn || '';
  const breedEn = raw?.breed?.en || raw?.breed_en || breedBn;
  const colorBn = raw?.color?.bn || raw?.color_bn || '';
  const colorEn = raw?.color?.en || raw?.color_en || colorBn;
  const teethBn = raw?.teeth?.bn || raw?.teeth_bn || '';
  const teethEn = raw?.teeth?.en || raw?.teeth_en || teethBn;

  const liveWeightKg = Number(raw?.liveWeightKg) || 0;
  const priceBdt = Number(raw?.priceBDT ?? raw?.priceBdt) || 0;
  const status = resolveCanonicalStatus(raw);

  const weightHidden = isWeightHiddenForAnimal(tagId, contestConfig);
  const breakdown = calculateQurbaniBreakdown({
    liveWeightKg,
    totalPriceBDT: priceBdt,
    animalType: categoryKey,
  });

  const healthBn = isCattle
    ? [raw?.feedNote?.bn, raw?.feedingHistory?.bn, raw?.vaccinationStatus?.bn].filter(Boolean).join(' ')
    : raw?.healthNote?.bn || raw?.healthNote_bn || '';
  const healthEn = isCattle
    ? [raw?.feedNote?.en, raw?.feedingHistory?.en, raw?.vaccinationStatus?.en].filter(Boolean).join(' ')
    : raw?.healthNote?.en || raw?.healthNote_en || '';

  return {
    tagId,
    name: { bn: nameBn, en: nameEn },
    species: isCattle
      ? { key: 'cattle', bn: 'গরু', en: 'Cattle' }
      : {
          key: categoryKey,
          bn: raw?.categoryLabel?.bn || categoryMeta?.bn || categoryKey,
          en: raw?.categoryLabel?.en || categoryMeta?.en || categoryKey,
        },
    breedKey: isCattle ? raw?.breedKey || '' : categoryKey,
    breed: { bn: breedBn, en: breedEn },
    color: { bn: colorBn, en: colorEn },
    teeth: { bn: teethBn, en: teethEn },
    liveWeightKg: weightHidden ? 'HIDDEN_FOR_CONTEST' : liveWeightKg,
    estimatedMeatKg: weightHidden ? 'HIDDEN_FOR_CONTEST' : breakdown.totalMeatKg,
    _numericWeightKg: liveWeightKg,
    priceBdt,
    photoUrl: raw?.image || categoryMeta?.image || '',
    status,
    healthSummary: {
      bn: healthBn,
      en: healthEn,
    },
    deepLinkUrl: buildAnimalDeepLinkUrl(tagId),
    _searchableText: [
      tagId,
      tagId.replace(/^#/, ''),
      nameBn,
      nameEn,
      breedBn,
      breedEn,
      colorBn,
      colorEn,
      teethBn,
      teethEn,
      categoryKey,
      categoryMeta?.bn,
      categoryMeta?.en,
      healthBn,
      healthEn,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
  };
}

/**
 * Strip internal helper properties before returning matched animals to the LLM prompt.
 * @param {any} item
 */
function toPublicAnimalRecord(item) {
  return {
    tagId: item.tagId,
    name: item.name,
    species: item.species,
    breed: item.breed,
    color: item.color,
    teeth: item.teeth,
    liveWeightKg: item.liveWeightKg,
    estimatedMeatKg: item.estimatedMeatKg,
    priceBdt: item.priceBdt,
    photoUrl: item.photoUrl,
    status: item.status,
    healthSummary: item.healthSummary,
    deepLinkUrl: item.deepLinkUrl,
  };
}

/**
 * Compute real-time aggregate inventory metrics from live cattle & other livestock lists.
 * @param {Array<any>} normalizedAnimals
 */
function buildInventorySummary(normalizedAnimals) {
  const cattle = normalizedAnimals.filter((a) => a.species.key === 'cattle');
  const others = normalizedAnimals.filter((a) => a.species.key !== 'cattle');

  const availableCattle = cattle.filter((a) => a.status === 'Available');
  const cattlePrices = cattle.map((a) => a.priceBdt).filter((p) => p > 0);
  const cattleWeights = cattle.map((a) => a._numericWeightKg).filter((w) => w > 0);

  const categories = {};
  for (const [catKey, meta] of Object.entries(LIVESTOCK_CATEGORY_META)) {
    const group = others.filter((a) => a.species.key === catKey);
    const prices = group.map((a) => a.priceBdt).filter((p) => p > 0);
    categories[catKey] = {
      labelBn: meta.bn,
      labelEn: meta.en,
      total: group.length,
      available: group.filter((a) => a.status === 'Available').length,
      startingPriceBdt: prices.length > 0 ? Math.min(...prices) : 0,
    };
  }

  return {
    totalAnimals: normalizedAnimals.length,
    totalAvailable: normalizedAnimals.filter((a) => a.status === 'Available').length,
    cattle: {
      total: cattle.length,
      available: availableCattle.length,
      booked: cattle.filter((a) => a.status === 'Booked').length,
      sold: cattle.filter((a) => a.status === 'Sold').length,
      startingPriceBdt: cattlePrices.length > 0 ? Math.min(...cattlePrices) : 0,
      maxPriceBdt: cattlePrices.length > 0 ? Math.max(...cattlePrices) : 0,
      minWeightKg: cattleWeights.length > 0 ? Math.min(...cattleWeights) : 0,
      maxWeightKg: cattleWeights.length > 0 ? Math.max(...cattleWeights) : 0,
    },
    otherLivestock: {
      total: others.length,
      available: others.filter((a) => a.status === 'Available').length,
      categories,
    },
  };
}

/**
 * Merge live `farmConfig` / `siteConfig` from StoreContext with verified static defaults.
 * @param {any} farmConfig
 * @param {any} contestConfig
 */
function buildGroundedFarmFacts(farmConfig, contestConfig) {
  const safeSiteConfig = normalizeSiteConfig(INITIAL_SITE_CONFIG, farmConfig || {});
  const safeContest = contestConfig || INITIAL_CONTEST_CONFIG;

  return {
    farmName: OHEE_AGRO_KNOWLEDGE_BASE.farmName,
    location: {
      en: safeSiteConfig.farmAddress?.en || OHEE_AGRO_KNOWLEDGE_BASE.location.en,
      bn: safeSiteConfig.farmAddress?.bn || OHEE_AGRO_KNOWLEDGE_BASE.location.bn,
      shortEn: OHEE_AGRO_KNOWLEDGE_BASE.location.shortEn,
      shortBn: OHEE_AGRO_KNOWLEDGE_BASE.location.shortBn,
    },
    contacts: {
      displayPhone: safeSiteConfig.phone || OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.displayPhone,
      displayPhoneBn: safeSiteConfig.phoneBn || OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.displayPhoneBn,
      telLink: `tel:+${String(safeSiteConfig.phone || '8801727507778').replace(/[^\d]/g, '')}`,
      whatsappNumber: safeSiteConfig.whatsappNumber || OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.whatsappNumber,
      whatsappUrl: safeSiteConfig.whatsappUrl || OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.whatsappUrl,
      email: safeSiteConfig.email || OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.email,
      mailtoLink: `mailto:${safeSiteConfig.email || OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.email}`,
      facebookPage: safeSiteConfig.facebookUrl || OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.facebookPage,
      messengerUrl: safeSiteConfig.messengerUrl || OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.messengerUrl,
      visitingHours: OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.visitingHours,
    },
    services: OHEE_AGRO_KNOWLEDGE_BASE.services,
    websiteFeatures: OHEE_AGRO_KNOWLEDGE_BASE.websiteFeatures,
    activeContest: safeContest?.isActive
      ? {
          isActive: true,
          featuredAnimalTag: safeContest.featuredAnimalTag,
          hideExactWeight: Boolean(safeContest.hideExactWeight),
          prizeTitle: safeContest.prizeTitle,
          deadline: safeContest.deadline,
        }
      : { isActive: false },
    strictGroundingRule:
      'Only cite tagIds, prices, live weights, availability statuses, and contact details present in this JSON context. If an animal weight is HIDDEN_FOR_CONTEST, never guess or reveal it.',
  };
}

/**
 * Analyze a user's natural language query (Bangla, Banglish, or English) into structured filters.
 * @param {string} userQuery
 */
export function analyzeUserQuery(userQuery = '') {
  const normalizedQuery = normalizeDigits(String(userQuery || '').trim());
  const lower = normalizedQuery.toLowerCase();

  // Extract explicit Tag IDs like #OA-101, OA-104, OA-L207, L205
  const tagMatches = [
    ...normalizedQuery.matchAll(/#?(?:oa[-\s]?l?\d+|l\d{3,4})\b/gi),
  ].map((m) => {
    const raw = m[0].replace(/^#+/, '').replace(/\s+/g, '').toUpperCase();
    if (/^L\d+$/.test(raw)) return `#OA-${raw}`;
    if (/^OA\d+$/.test(raw)) return `#OA-${raw.slice(2)}`;
    if (/^OAL\d+$/.test(raw)) return `#OA-${raw.slice(2)}`;
    return `#${raw}`;
  });
  const detectedTags = [...new Set(tagMatches)];

  // Detect requested species
  const detectedSpecies = [];
  for (const [speciesKey, terms] of Object.entries(SPECIES_KEYWORDS)) {
    if (terms.some((term) => lower.includes(term.toLowerCase()))) {
      detectedSpecies.push(speciesKey);
    }
  }

  // Detect requested breeds
  const detectedBreeds = [];
  for (const [breedKey, terms] of Object.entries(BREED_KEYWORDS)) {
    if (terms.some((term) => lower.includes(term.toLowerCase()))) {
      detectedBreeds.push(breedKey);
    }
  }

  // Detect requested coat colors
  const detectedColors = [];
  for (const colorGroup of COLOR_KEYWORDS) {
    if (colorGroup.terms.some((term) => lower.includes(term.toLowerCase()))) {
      detectedColors.push(colorGroup);
    }
  }

  const weightRangeKg = extractWeightFilter(lower);
  const budgetRangeBdt = extractBudgetFilter(lower);

  let availabilityFilter = null;
  if (/(available|ready|khali|খালি|বুকিং চলছে|আছে|পাওয়া যাবে|পাওয়া যাবে)/i.test(lower)) {
    availabilityFilter = 'Available';
  } else if (/(booked|reserved|বুকড)/i.test(lower)) {
    availabilityFilter = 'Booked';
  } else if (/(sold|বিক্রিত|বিক্রি হয়ে গেছে)/i.test(lower)) {
    availabilityFilter = 'Sold';
  }

  let sortIntent = 'relevance';
  if (/(cheapest|lowest|budget|kom dam|সবচেয়ে কম|সস্তা|কম দামের)/i.test(lower)) {
    sortIntent = 'price-asc';
  } else if (/(most expensive|highest price|সবচেয়ে বেশি দাম|দামি)/i.test(lower)) {
    sortIntent = 'price-desc';
  } else if (/(heaviest|biggest|largest|highest weight|সবচেয়ে বড়|সবচেয়ে ওজন|বেশি ওজন)/i.test(lower)) {
    sortIntent = 'weight-desc';
  }

  return {
    originalQuery: String(userQuery || ''),
    normalizedQuery,
    detectedTags,
    detectedSpecies,
    detectedBreeds,
    detectedColorKeys: detectedColors.map((c) => c.key),
    _colorGroups: detectedColors,
    weightRangeKg,
    budgetRangeBdt,
    availabilityFilter,
    sortIntent,
  };
}

/**
 * Smart Hybrid Retriever for Ohee Agro's client-side RAG engine.
 * Synchronizes directly with live StoreContext arrays (`cattle`, `otherLivestock`, `farmConfig`),
 * retrieves top matching animals across Bangla/Banglish/English queries, and bundles
 * real-time inventory stats plus verified farm facts so the chatbot never hallucinates.
 *
 * @param {string} userQuery
 * @param {{
 *   cattle?: Array<any>,
 *   cattleList?: Array<any>,
 *   otherLivestock?: Array<any>,
 *   farmConfig?: any,
 *   siteConfig?: any,
 *   contestConfig?: any,
 * }} [storeData={}]
 * @param {{ maxResults?: number }} [options={}]
 */
export function retrieveRelevantContext(userQuery = '', storeData = {}, options = {}) {
  const maxResults = Math.max(1, Number(options?.maxResults) || 6);

  // Live store sync with clean fallbacks to seeded catalog data
  const liveCattle =
    Array.isArray(storeData?.cattle) && storeData.cattle.length > 0
      ? storeData.cattle
      : Array.isArray(storeData?.cattleList) && storeData.cattleList.length > 0
      ? storeData.cattleList
      : getInitialCattleCatalog() || CATTLE_CATALOG;

  const liveLivestock =
    Array.isArray(storeData?.otherLivestock) && storeData.otherLivestock.length > 0
      ? storeData.otherLivestock
      : getInitialOtherLivestockCatalog() || OTHER_LIVESTOCK_CATALOG;

  const liveFarmConfig = storeData?.farmConfig || storeData?.siteConfig || INITIAL_SITE_CONFIG;
  const liveContestConfig = storeData?.contestConfig || INITIAL_CONTEST_CONFIG;

  const normalizedAnimals = [
    ...liveCattle.map((item) => normalizeAnimalForRAG(item, 'cattle', liveContestConfig)),
    ...liveLivestock.map((item) => normalizeAnimalForRAG(item, 'livestock', liveContestConfig)),
  ];

  const analysis = analyzeUserQuery(userQuery);
  const queryTokens = analysis.normalizedQuery
    .toLowerCase()
    .split(/[\s,?.!।/\\()]+/)
    .filter((token) => token.length >= 2);

  // Score every animal using hybrid exact + attribute + lexical retrieval
  const scored = normalizedAnimals.map((animal) => {
    let score = 0;
    let hardFilterMiss = false;

    // 1. Exact Tag ID match
    if (analysis.detectedTags.length > 0) {
      if (analysis.detectedTags.includes(animal.tagId)) {
        score += 120;
      } else {
        hardFilterMiss = true;
      }
    }

    // 2. Species match
    if (analysis.detectedSpecies.length > 0) {
      if (analysis.detectedSpecies.includes(animal.species.key)) {
        score += 35;
      } else {
        hardFilterMiss = true;
      }
    }

    // 3. Breed match
    if (analysis.detectedBreeds.length > 0) {
      const breedHaystack = `${animal.breedKey} ${animal.breed.bn} ${animal.breed.en} ${animal.name.bn} ${animal.name.en}`.toLowerCase();
      const matchedBreed = analysis.detectedBreeds.some((b) =>
        BREED_KEYWORDS[b]?.some((term) => breedHaystack.includes(term.toLowerCase()))
      );
      if (matchedBreed) {
        score += 28;
      } else {
        hardFilterMiss = true;
      }
    }

    // 4. Coat color match
    if (analysis._colorGroups.length > 0) {
      const colorHaystack = `${animal.color.bn} ${animal.color.en} ${animal.name.bn} ${animal.name.en}`.toLowerCase();
      const matchedColor = analysis._colorGroups.some((group) =>
        group.terms.some((term) => colorHaystack.includes(term.toLowerCase()))
      );
      if (matchedColor) {
        score += 20;
      } else {
        score -= 10;
      }
    }

    // 5. Weight range filter
    if (analysis.weightRangeKg) {
      const { minKg, maxKg } = analysis.weightRangeKg;
      const w = animal._numericWeightKg;
      const fitsMin = minKg === null || w >= minKg;
      const fitsMax = maxKg === null || w <= maxKg;
      if (fitsMin && fitsMax) {
        score += 22;
      } else {
        hardFilterMiss = true;
      }
    }

    // 6. Budget / price range filter
    if (analysis.budgetRangeBdt) {
      const { minBdt, maxBdt } = analysis.budgetRangeBdt;
      const p = animal.priceBdt;
      const fitsMin = minBdt === null || p >= minBdt;
      const fitsMax = maxBdt === null || p <= maxBdt;
      if (fitsMin && fitsMax) {
        score += 24;
      } else {
        hardFilterMiss = true;
      }
    }

    // 7. Availability filter
    if (analysis.availabilityFilter) {
      if (animal.status === analysis.availabilityFilter) {
        score += 15;
      } else {
        hardFilterMiss = true;
      }
    } else if (animal.status === 'Available') {
      // Slight boost for currently bookable animals when status isn't explicitly constrained
      score += 4;
    }

    // 8. General keyword overlap across bilingual metadata
    for (const token of queryTokens) {
      if (animal._searchableText.includes(token)) {
        score += 5;
      }
    }

    return { animal, score, hardFilterMiss };
  });

  const strictMatches = scored.filter((entry) => !entry.hardFilterMiss && entry.score > 4);
  const softMatches = scored.filter((entry) => entry.score > 4);

  let selected = strictMatches.length > 0 ? strictMatches : softMatches;

  // Fallback for general/non-catalog queries (e.g. farm location, services, hours):
  // include top available representative animals so the assistant stays grounded.
  if (selected.length === 0) {
    selected = scored.filter((entry) => entry.animal.status === 'Available');
    if (selected.length === 0) {
      selected = scored;
    }
  }

  // Apply requested sort order on top of relevance
  const sorted = [...selected].sort((a, b) => {
    if (analysis.sortIntent === 'price-asc') {
      return a.animal.priceBdt - b.animal.priceBdt || b.score - a.score;
    }
    if (analysis.sortIntent === 'price-desc') {
      return b.animal.priceBdt - a.animal.priceBdt || b.score - a.score;
    }
    if (analysis.sortIntent === 'weight-desc') {
      return b.animal._numericWeightKg - a.animal._numericWeightKg || b.score - a.score;
    }
    return b.score - a.score || a.animal.priceBdt - b.animal.priceBdt;
  });

  // If user asked about multiple species (e.g. "দুম্বা ও ছাগল"), ensure top results include representation from each requested species
  let orderedResults = sorted;
  if (analysis.detectedSpecies.length > 1) {
    const picked = [];
    const seenTags = new Set();
    let added = true;
    let round = 0;
    while (picked.length < maxResults && added) {
      added = false;
      for (const speciesKey of analysis.detectedSpecies) {
        const candidates = sorted.filter(
          (entry) => entry.animal.species.key === speciesKey && !seenTags.has(entry.animal.tagId)
        );
        if (candidates[0]) {
          picked.push(candidates[0]);
          seenTags.add(candidates[0].animal.tagId);
          added = true;
        }
      }
      round += 1;
      if (round > maxResults) break;
    }
    const remaining = sorted.filter((entry) => !seenTags.has(entry.animal.tagId));
    orderedResults = [...picked, ...remaining];
  }

  return {
    queryAnalysis: {
      originalQuery: analysis.originalQuery,
      detectedTags: analysis.detectedTags,
      detectedSpecies: analysis.detectedSpecies,
      detectedBreeds: analysis.detectedBreeds,
      detectedColorKeys: analysis.detectedColorKeys,
      weightRangeKg: analysis.weightRangeKg,
      budgetRangeBdt: analysis.budgetRangeBdt,
      availabilityFilter: analysis.availabilityFilter,
      sortIntent: analysis.sortIntent,
      strictMatchCount: strictMatches.length,
    },
    matchedAnimals: orderedResults.slice(0, maxResults).map((entry) => toPublicAnimalRecord(entry.animal)),
    inventorySummary: buildInventorySummary(normalizedAnimals),
    farmFacts: buildGroundedFarmFacts(liveFarmConfig, liveContestConfig),
  };
}
