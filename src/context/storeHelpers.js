import {
  CATTLE_CATALOG,
  FARM_CONTACT,
  LIVESTOCK_CATEGORY_META,
  OTHER_LIVESTOCK_CATALOG,
} from '../data/farmData';
import { translations } from '../i18n/translations';

export const STORE_STORAGE_KEY = 'ohee-agro-store-v9';
export const ADMIN_SESSION_STORAGE_KEY = 'ohee-agro-admin-session-v1';

export const ADMIN_CREDENTIALS = {
  email: 'admin@oheeagro.com',
  password: 'ohee2026',
};

export const INITIAL_SITE_CONFIG = {
  phone: '+880 1727-507778',
  phoneBn: '+৮৮০ ১৭২৭-৫০৭৭৭৮',
  whatsappNumber: FARM_CONTACT.whatsappNumber,
  whatsappUrl: FARM_CONTACT.whatsappUrl,
  facebookUrl: FARM_CONTACT.facebookUrl,
  messengerUrl: FARM_CONTACT.messengerUrl,
  facebookHandle: 'facebook.com/oheeagro',
  email: 'binohee0@gmail.com',
  farmAddress: {
    bn: translations.bn.footer.address,
    en: translations.en.footer.address,
  },
  heroTitle: {
    bn: translations.bn.home.hero.title,
    en: translations.en.home.hero.title,
  },
  heroSubtitle: {
    bn: translations.bn.home.hero.subtitle,
    en: translations.en.home.hero.subtitle,
  },
  announcementEnabled: true,
  announcementText: {
    bn: '✨ সামনের ঈদের স্পেশাল অফার চলছে! আপনার পছন্দের সুস্থ ও শতভাগ প্রাকৃতিক পশু অগ্রিম বুকিং করুন ওহি অ্যাগ্রোতে • খামার থেকে সরাসরি হোম ডেলিভারি সুবিধা • কল করুন: +880 1727-507778 ✨',
    en: '✨ Upcoming Eid Special Offer is Live! Pre-book your 100% organic, healthy livestock at Ohee Agro • Direct Farm-to-Home Delivery Available • Call: +880 1727-507778 ✨',
  },
};

export function normalizeInquiryStatus(status) {
  if (status === 'pending' || status === 'new') return 'new';
  if (status === 'contacted') return 'contacted';
  if (status === 'completed' || status === 'confirmed') return 'confirmed';
  return 'new';
}

export const INITIAL_INQUIRIES = [
  {
    id: 'inq-1001',
    type: 'cattle',
    customerName: 'তানভীর আহমেদ চৌধুরী',
    customerPhone: '01712-445566',
    subject: {
      bn: 'কোরবানির গরু #OA-104 (রয়েল শাহীওয়াল ষাঁড়) বুকিং অনুরোধ',
      en: 'Qurbani Cattle #OA-104 (Royal Sahiwal Bull) Booking Request',
    },
    message:
      'আসসালামু আলাইকুম ওহি অ্যাগ্রো! আমি কোরবানির গরু #OA-104 (রয়েল শাহীওয়াল ষাঁড়, ৪২৫ কেজি) বুকিং করতে আগ্রহী।',
    channel: 'whatsapp',
    status: 'contacted',
    createdAt: '2026-12-06T10:30:00.000Z',
  },
  {
    id: 'inq-1002',
    type: 'livestock',
    customerName: 'ডা. ফারহানা রহমান',
    customerPhone: '01819-778899',
    subject: {
      bn: 'দুম্বা বুকিং অনুরোধ #OA-L205 (তুর্কি ফ্যাট-টেইলড দুম্বা)',
      en: 'Livestock Booking #OA-L205 (Turkish Fat-Tailed Dumba)',
    },
    message:
      'আসসালামু আলাইকুম ওহি অ্যাগ্রো! আমি #OA-L205 (তুর্কি ফ্যাট-টেইলড দুম্বা, ৮২ কেজি) বুকিং ও লাইভ ভিডিও কলের সময় জানতে চাই।',
    channel: 'facebook',
    status: 'new',
    createdAt: '2026-12-07T08:15:00.000Z',
  },
  {
    id: 'inq-1003',
    type: 'visit',
    customerName: 'মাহমুদুল হাসান',
    customerPhone: '01911-334455',
    subject: {
      bn: 'খামার পরিদর্শন বুকিং (তারাকান্দি খামার)',
      en: 'Farm Visit Booking (Tarakandi Farm)',
    },
    message:
      'Preferred Date: 2026-12-12 | Purpose: Cattle & Exotic Livestock Visit | Notes: Inspecting Sahiwal bull & Meherpur Garol',
    channel: 'whatsapp',
    status: 'confirmed',
    createdAt: '2026-12-05T14:20:00.000Z',
  },
];

export function normalizeBilingualField(input, nestedKey, flatBnKey, flatEnKey, fallback = '') {
  const existing = input?.[nestedKey];
  const bn =
    input?.[flatBnKey] !== undefined
      ? String(input[flatBnKey])
      : existing?.bn !== undefined
      ? String(existing.bn)
      : fallback;
  const en =
    input?.[flatEnKey] !== undefined
      ? String(input[flatEnKey])
      : existing?.en !== undefined
      ? String(existing.en)
      : bn || fallback;
  return { bn, en };
}

export function normalizeCattleRecord(raw) {
  const status =
    raw.status === 'booked' || raw.status === 'sold' || raw.status === 'available'
      ? raw.status
      : raw.available === false
      ? 'booked'
      : 'available';

  const rawTagClean = String(raw.rawTag || raw.tag || 'OA-NEW').replace(/^#/, '');
  const tag = raw.tag && String(raw.tag).startsWith('#') ? String(raw.tag) : `#${rawTagClean}`;

  return {
    id: raw.id || `cattle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tag,
    rawTag: rawTagClean,
    image: raw.image || '/src/assets/images/bull_deshi_1796581241632.jpg',
    liveWeightKg: Number(raw.liveWeightKg) || 0,
    priceBdt: Number(raw.priceBdt) || 0,
    breedKey: raw.breedKey || 'deshi',
    breed: normalizeBilingualField(raw, 'breed', 'breed_bn', 'breed_en'),
    name: normalizeBilingualField(raw, 'name', 'name_bn', 'name_en'),
    teeth: normalizeBilingualField(raw, 'teeth', 'teeth_bn', 'teeth_en'),
    color: normalizeBilingualField(raw, 'color', 'color_bn', 'color_en'),
    feedNote: normalizeBilingualField(raw, 'feedNote', 'feedNote_bn', 'feedNote_en'),
    feedingHistory: normalizeBilingualField(
      raw,
      'feedingHistory',
      'feedingHistory_bn',
      'feedingHistory_en'
    ),
    vaccinationStatus: normalizeBilingualField(
      raw,
      'vaccinationStatus',
      'vaccinationStatus_bn',
      'vaccinationStatus_en'
    ),
    status,
    available: status === 'available',
  };
}

export function normalizeLivestockStatus(status, availableFallback = true) {
  const lowered = String(status || '').trim().toLowerCase();
  if (lowered === 'booked') return 'Booked';
  if (lowered === 'sold') return 'Sold';
  if (lowered === 'available') return 'Available';
  return availableFallback === false ? 'Booked' : 'Available';
}

export function normalizeLivestockRecord(raw) {
  const category = LIVESTOCK_CATEGORY_META[raw?.category] ? raw.category : 'goat';
  const categoryMeta = LIVESTOCK_CATEGORY_META[category];

  const rawTagClean = String(raw?.rawTag || raw?.tagId || raw?.tag || 'OA-LNEW').replace(/^#/, '');
  const tagId = `#${rawTagClean}`;

  const status = normalizeLivestockStatus(raw?.status, raw?.available);
  const statusKey = status.toLowerCase();

  const name = normalizeBilingualField(raw, 'name', 'name_bn', 'name_en');
  const breed = normalizeBilingualField(raw, 'breed', 'breed_bn', 'breed_en');
  const teeth = normalizeBilingualField(raw, 'teeth', 'teeth_bn', 'teeth_en');
  const color = normalizeBilingualField(raw, 'color', 'color_bn', 'color_en');
  const healthNote = normalizeBilingualField(
    raw,
    'healthNote',
    'healthNote_bn',
    'healthNote_en'
  );

  const liveWeightKg = Number(raw?.liveWeightKg) || 0;
  const priceBDT = Number(raw?.priceBDT ?? raw?.priceBdt) || 0;

  return {
    id: raw?.id || `livestock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tagId,
    tag: tagId,
    rawTag: rawTagClean,
    category,
    categoryLabel: {
      bn: categoryMeta.bn,
      en: categoryMeta.en,
    },
    name,
    name_bn: name.bn,
    name_en: name.en,
    breed,
    breed_bn: breed.bn,
    breed_en: breed.en,
    liveWeightKg,
    teeth,
    teeth_bn: teeth.bn,
    teeth_en: teeth.en,
    color,
    color_bn: color.bn,
    color_en: color.en,
    priceBDT,
    priceBdt: priceBDT,
    status,
    statusKey,
    available: status === 'Available',
    image: raw?.image || categoryMeta.image,
    healthNote,
    healthNote_bn: healthNote.bn,
    healthNote_en: healthNote.en,
  };
}

export function normalizeSiteConfig(currentConfig, updates = {}) {
  const mergedSource = { ...INITIAL_SITE_CONFIG, ...(currentConfig || {}), ...(updates || {}) };
  const nextWhatsappRaw = String(mergedSource.whatsappNumber || INITIAL_SITE_CONFIG.whatsappNumber).replace(/[^\d]/g, '');
  const nextWhatsapp = nextWhatsappRaw || '8801727507778';
  const nextPhone = String(mergedSource.phone || INITIAL_SITE_CONFIG.phone);
  const nextFacebookUrl = String(mergedSource.facebookUrl || INITIAL_SITE_CONFIG.facebookUrl).trim();
  const nextEmail = String(mergedSource.email || INITIAL_SITE_CONFIG.email).trim();

  return {
    phone: nextPhone,
    phoneBn: String(mergedSource.phoneBn || '+৮৮০ ১৭২৭-৫০৭৭৭৮'),
    whatsappNumber: nextWhatsapp,
    whatsappUrl: `https://wa.me/${nextWhatsapp}`,
    facebookUrl: nextFacebookUrl || 'https://www.facebook.com/oheeagro/',
    messengerUrl: 'https://m.me/oheeagro',
    facebookHandle: String(mergedSource.facebookHandle || 'facebook.com/oheeagro'),
    email: nextEmail || 'binohee0@gmail.com',
    farmAddress: normalizeBilingualField(
      mergedSource,
      'farmAddress',
      'farmAddress_bn',
      'farmAddress_en',
      INITIAL_SITE_CONFIG.farmAddress.en
    ),
    heroTitle: normalizeBilingualField(
      mergedSource,
      'heroTitle',
      'heroTitle_bn',
      'heroTitle_en',
      INITIAL_SITE_CONFIG.heroTitle.en
    ),
    heroSubtitle: normalizeBilingualField(
      mergedSource,
      'heroSubtitle',
      'heroSubtitle_bn',
      'heroSubtitle_en',
      INITIAL_SITE_CONFIG.heroSubtitle.en
    ),
    announcementEnabled:
      updates.announcementEnabled !== undefined
        ? Boolean(updates.announcementEnabled)
        : currentConfig.announcementEnabled !== undefined
        ? Boolean(currentConfig.announcementEnabled)
        : true,
    announcementText: normalizeBilingualField(
      mergedSource,
      'announcementText',
      'announcementText_bn',
      'announcementText_en',
      INITIAL_SITE_CONFIG.announcementText.en
    ),
  };
}

export function getNextCattleStatus(currentStatus) {
  if (currentStatus === 'available') return 'booked';
  if (currentStatus === 'booked') return 'sold';
  return 'available';
}

export function getNextLivestockStatus(currentStatus) {
  const lowered = String(currentStatus || '').toLowerCase();
  if (lowered === 'available') return 'Booked';
  if (lowered === 'booked') return 'Sold';
  return 'Available';
}

export function getInitialCattleCatalog() {
  return CATTLE_CATALOG.map((item) => normalizeCattleRecord(item));
}

export function getInitialOtherLivestockCatalog() {
  return OTHER_LIVESTOCK_CATALOG.map((item) => normalizeLivestockRecord(item));
}

export const INITIAL_CONTEST_CONFIG = {
  isActive: true,
  featuredAnimalTag: '#OA-L207',
  hideExactWeight: true,
  prizeTitle: {
    bn: 'খামার ভিআইপি ভিজিট ও ৳১৫,০০০ কোরবানি ভাউচার',
    en: 'VIP Farm Tour & ৳15,000 Qurbani Gift Voucher',
  },
  deadline: '2026-12-20T23:59:00+06:00',
  facebookPostUrl: FARM_CONTACT.facebookUrl,
};

export const INITIAL_CONTEST_ENTRIES = [
  {
    id: 'ce-101',
    animalTag: '#OA-L207',
    customerName: 'আরিফুল ইসলাম',
    customerPhone: '01715-667788',
    guessedWeightKg: 546,
    submittedAt: '2026-12-06T09:40:00.000Z',
  },
  {
    id: 'ce-102',
    animalTag: '#OA-L207',
    customerName: 'নুসরাত জাহান',
    customerPhone: '01822-334411',
    guessedWeightKg: 525,
    submittedAt: '2026-12-06T14:20:00.000Z',
  },
  {
    id: 'ce-103',
    animalTag: '#OA-L207',
    customerName: 'কামরুজ্জামান সজীব',
    customerPhone: '01914-882299',
    guessedWeightKg: 538,
    submittedAt: '2026-12-07T07:10:00.000Z',
  },
];

export function normalizeContestConfig(currentConfig = INITIAL_CONTEST_CONFIG, updates = {}) {
  const merged = { ...INITIAL_CONTEST_CONFIG, ...currentConfig, ...updates };
  const rawTag = String(merged.featuredAnimalTag || '#OA-L207').trim().replace(/^#+/, '').toUpperCase();
  const featuredAnimalTag = rawTag ? `#${rawTag}` : '#OA-L207';

  return {
    isActive: Boolean(merged.isActive),
    featuredAnimalTag,
    hideExactWeight: Boolean(merged.hideExactWeight),
    prizeTitle: normalizeBilingualField(
      merged,
      'prizeTitle',
      'prizeTitle_bn',
      'prizeTitle_en',
      INITIAL_CONTEST_CONFIG.prizeTitle.en
    ),
    deadline: String(merged.deadline || INITIAL_CONTEST_CONFIG.deadline),
    facebookPostUrl: String(merged.facebookPostUrl || FARM_CONTACT.facebookUrl).trim() || FARM_CONTACT.facebookUrl,
  };
}

export function normalizeContestEntry(raw = {}) {
  const rawTag = String(raw.animalTag || '#OA-L207').trim().replace(/^#+/, '').toUpperCase();
  return {
    id: raw.id || `ce-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    animalTag: rawTag ? `#${rawTag}` : '#OA-L207',
    customerName: String(raw.customerName || '').trim(),
    customerPhone: String(raw.customerPhone || '').trim(),
    guessedWeightKg: Number(raw.guessedWeightKg) || 0,
    submittedAt: raw.submittedAt || new Date().toISOString(),
  };
}
