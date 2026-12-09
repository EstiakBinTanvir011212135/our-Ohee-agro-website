import { formatLocalizedNumber, formatPrice, formatWeight, toBanglaDigits } from './formatters';

export const ANIMAL_YIELD_PRESETS = {
  cattle: {
    key: 'cattle',
    defaultYieldPercent: 58,
    minYieldPercent: 55,
    maxYieldPercent: 60,
    defaultShares: 7,
    supportsSevenShares: true,
    bn: 'গরু (Cattle)',
    en: 'Cattle / Bull',
  },
  buffalo: {
    key: 'buffalo',
    defaultYieldPercent: 58,
    minYieldPercent: 55,
    maxYieldPercent: 60,
    defaultShares: 7,
    supportsSevenShares: true,
    bn: 'মহিষ (Buffalo)',
    en: 'Buffalo',
  },
  camel: {
    key: 'camel',
    defaultYieldPercent: 57,
    minYieldPercent: 55,
    maxYieldPercent: 60,
    defaultShares: 7,
    supportsSevenShares: true,
    bn: 'উট (Camel)',
    en: 'Camel',
  },
  goat: {
    key: 'goat',
    defaultYieldPercent: 56,
    minYieldPercent: 55,
    maxYieldPercent: 60,
    defaultShares: 1,
    supportsSevenShares: false,
    bn: 'ছাগল (Goat)',
    en: 'Goat',
  },
  dumba: {
    key: 'dumba',
    defaultYieldPercent: 57,
    minYieldPercent: 55,
    maxYieldPercent: 60,
    defaultShares: 1,
    supportsSevenShares: false,
    bn: 'দুম্বা (Dumba)',
    en: 'Dumba',
  },
  garol: {
    key: 'garol',
    defaultYieldPercent: 56,
    minYieldPercent: 55,
    maxYieldPercent: 60,
    defaultShares: 1,
    supportsSevenShares: false,
    bn: 'গাড়ল (Garol)',
    en: 'Garol',
  },
};

export function clampYieldPercent(yieldPercent, animalType = 'cattle') {
  const preset = ANIMAL_YIELD_PRESETS[animalType] || ANIMAL_YIELD_PRESETS.cattle;
  const num = Number(yieldPercent);
  if (!Number.isFinite(num)) {
    return preset.defaultYieldPercent;
  }
  return Math.min(60, Math.max(55, Math.round(num * 10) / 10));
}

export function clampShareCount(shares) {
  const num = Math.round(Number(shares));
  if (!Number.isFinite(num) || num < 1) return 1;
  if (num > 7) return 7;
  return num;
}

export function roundKg(value) {
  return Math.round(Number(value || 0) * 10) / 10;
}

export function formatDecimalKg(kg, language = 'bn') {
  const rounded = roundKg(kg);
  const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  if (language === 'bn') {
    return `${toBanglaDigits(str)} কেজি`;
  }
  return `${str} kg`;
}

/**
 * @param {{ liveWeightKg?: number; totalPriceBDT?: number; animalType?: string; yieldPercent?: number; shares?: number }} [params]
 */
export function calculateQurbaniBreakdown({
  liveWeightKg = 0,
  totalPriceBDT = 0,
  animalType = 'cattle',
  yieldPercent = undefined,
  shares = 7,
} = {}) {
  const safeWeight = Math.max(0, Number(liveWeightKg) || 0);
  const safePrice = Math.max(0, Number(totalPriceBDT) || 0);
  const preset = ANIMAL_YIELD_PRESETS[animalType] || ANIMAL_YIELD_PRESETS.cattle;
  const effectiveYield = clampYieldPercent(yieldPercent ?? preset.defaultYieldPercent, animalType);
  const effectiveShares = clampShareCount(shares);

  const totalMeatKg = roundKg((safeWeight * effectiveYield) / 100);
  const familyShareKg = roundKg(totalMeatKg / 3);
  const relativesShareKg = roundKg(totalMeatKg / 3);
  const needyShareKg = roundKg(totalMeatKg / 3);

  const pricePerShareBDT = safePrice > 0 ? Math.round(safePrice / effectiveShares) : 0;
  const meatPerShareKg = roundKg(totalMeatKg / effectiveShares);
  const shareFamilyKg = roundKg(meatPerShareKg / 3);
  const shareRelativesKg = roundKg(meatPerShareKg / 3);
  const shareNeedyKg = roundKg(meatPerShareKg / 3);

  return {
    animalType: preset.key,
    supportsSevenShares: preset.supportsSevenShares,
    liveWeightKg: safeWeight,
    totalPriceBDT: safePrice,
    yieldPercent: effectiveYield,
    totalMeatKg,
    familyShareKg,
    relativesShareKg,
    needyShareKg,
    shares: effectiveShares,
    pricePerShareBDT,
    meatPerShareKg,
    shareFamilyKg,
    shareRelativesKg,
    shareNeedyKg,
  };
}

/**
 * @param {{ animalTag?: string; animalName?: string; breakdown?: ReturnType<typeof calculateQurbaniBreakdown>; language?: string }} [params]
 */
export function buildQurbaniBreakdownMessage({
  animalTag = '',
  animalName = '',
  breakdown = undefined,
  language = 'bn',
} = {}) {
  const calc = breakdown || calculateQurbaniBreakdown();
  const labelHeader = animalTag || animalName ? `${animalTag} ${animalName}`.trim() : '';

  if (language === 'bn') {
    const lines = [
      'ওহি অ্যাগ্রো — কোরবানি মাংস ও ভাগা হিসাব',
      labelHeader ? `নির্বাচিত পশু: ${labelHeader}` : null,
      `লাইভ ওজন: ${formatWeight(calc.liveWeightKg, 'bn')} (ফলন হার: ${toBanglaDigits(calc.yieldPercent)}%)`,
      `মোট সম্ভাব্য খাঁটি মাংস: ${formatDecimalKg(calc.totalMeatKg, 'bn')}`,
      `সুন্নাহ অনুযায়ী ৩ ভাগ (মোট): নিজ পরিবার ${formatDecimalKg(calc.familyShareKg, 'bn')} | আত্মীয় ${formatDecimalKg(calc.relativesShareKg, 'bn')} | অসহায়/দরিদ্র ${formatDecimalKg(calc.needyShareKg, 'bn')}`,
      `মোট মূল্য: ${formatPrice(calc.totalPriceBDT, 'bn')}`,
      `ভাগ সংখ্যা: ${formatLocalizedNumber(calc.shares, 'bn')} ভাগা`,
      `প্রতি ভাগায় খরচ: ${formatPrice(calc.pricePerShareBDT, 'bn')}`,
      `প্রতি ভাগায় মাংস: ${formatDecimalKg(calc.meatPerShareKg, 'bn')} (নিজ পরিবার ${formatDecimalKg(calc.shareFamilyKg, 'bn')})`,
      'বুকিং ও লাইভ ভিডিও কলের জন্য: https://www.facebook.com/OheeAgro',
    ];
    return lines.filter(Boolean).join('\n');
  }

  const lines = [
    'Ohee Agro — Qurbani Meat Yield & Share Breakdown',
    labelHeader ? `Selected Animal: ${labelHeader}` : null,
    `Live Weight: ${formatWeight(calc.liveWeightKg, 'en')} (Yield: ${calc.yieldPercent}%)`,
    `Estimated Pure Meat: ${formatDecimalKg(calc.totalMeatKg, 'en')}`,
    `Islamic 3-Way Split (Total): Own Family ${formatDecimalKg(calc.familyShareKg, 'en')} | Relatives ${formatDecimalKg(calc.relativesShareKg, 'en')} | Poor & Needy ${formatDecimalKg(calc.needyShareKg, 'en')}`,
    `Total Price: ${formatPrice(calc.totalPriceBDT, 'en')}`,
    `Shares Split: ${calc.shares} ${calc.shares === 1 ? 'Share' : 'Shares'}`,
    `Cost per Share: ${formatPrice(calc.pricePerShareBDT, 'en')}`,
    `Meat per Share: ${formatDecimalKg(calc.meatPerShareKg, 'en')} (Own Family ${formatDecimalKg(calc.shareFamilyKg, 'en')})`,
    'Explore & Book: https://www.facebook.com/OheeAgro',
  ];
  return lines.filter(Boolean).join('\n');
}

export function buildVideoCallScheduleMessage({
  tagId = '#OA-101',
  animalName = '',
  dayLabel = '',
  slotLabel = '',
  customerName = '',
  language = 'bn',
} = {}) {
  const cleanTag = tagId || '#OA-101';
  if (language === 'bn') {
    const parts = [
      `আসসালামু আলাইকুম Ohee Agro, আমি [${cleanTag}]${animalName ? ` (${animalName})` : ''} পশুটি লাইভ ভিডিও কলে এবং ডিজিটাল স্কেলে ওজন দেখতে চাই।`,
    ];
    if (dayLabel || slotLabel) {
      parts.push(`পছন্দের সময়: ${[dayLabel, slotLabel].filter(Boolean).join(' — ')}`);
    }
    if (customerName.trim()) {
      parts.push(`নাম: ${customerName.trim()}`);
    }
    return parts.join('\n');
  }

  const parts = [
    `Assalamu Alaikum Ohee Agro, I want to inspect [${cleanTag}]${animalName ? ` (${animalName})` : ''} live on a Video Call and verify its Digital Scale weight.`,
  ];
  if (dayLabel || slotLabel) {
    parts.push(`Preferred Slot: ${[dayLabel, slotLabel].filter(Boolean).join(' — ')}`);
  }
  if (customerName.trim()) {
    parts.push(`Name: ${customerName.trim()}`);
  }
  return parts.join('\n');
}
