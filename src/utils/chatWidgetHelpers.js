import { formatPrice, formatWeight } from './formatters';
import { buildWhatsAppLink } from './farmFilters';

export const QUICK_SUGGESTION_CHIPS = [
  {
    id: 'cattle-budget',
    bn: '১.৫ লক্ষ টাকার মধ্যে গরু দেখান',
    en: 'Cattle under 1.5 Lakh',
  },
  {
    id: 'dumba-goat',
    bn: 'দুম্বা ও ছাগল কী কী আছে?',
    en: 'Available Dumba & Goats',
  },
  {
    id: 'meat-rules',
    bn: 'কোরবানির মাংস হিসাব ও নিয়ম',
    en: 'Qurbani Meat & Rules',
  },
  {
    id: 'video-booking',
    bn: 'লাইভ ভিডিও কল ও বুকিং',
    en: 'Live Video Call & Booking',
  },
];

export function buildMiniCardWhatsAppUrl(
  animal,
  language = 'bn',
  whatsappNumber = '8801727507778'
) {
  const tagId = animal?.tagId || '';
  const name =
    language === 'bn'
      ? animal?.name?.bn || animal?.name?.en || ''
      : animal?.name?.en || animal?.name?.bn || '';
  const priceText = formatPrice(animal?.priceBdt || 0, language);
  const isContestMasked = animal?.liveWeightKg === 'HIDDEN_FOR_CONTEST';
  const weightText = isContestMasked
    ? language === 'bn'
      ? 'কনটেস্টের জন্য গোপন'
      : 'Hidden for Contest'
    : formatWeight(animal?.liveWeightKg || 0, language);

  const text =
    language === 'bn'
      ? `আসসালামু আলাইকুম ওহি অ্যাগ্রো! আমি ${tagId} (${name}, ওজন: ${weightText}, মূল্য: ${priceText}) বুকিং করতে আগ্রহী। অনুগ্রহ করে বিস্তারিত জানাবেন।`
      : `Assalamu Alaikum Ohee Agro! I would like to book ${tagId} (${name}, Weight: ${weightText}, Price: ${priceText}). Please share booking details.`;

  return buildWhatsAppLink(text, whatsappNumber);
}

export function getInitialAssistantMessage(language = 'bn') {
  return {
    id: `welcome-${language}`,
    role: 'model',
    text:
      language === 'bn'
        ? 'আসসালামু আলাইকুম! আমি ওহি অ্যাগ্রো এআই সহায়ক। তারাকান্দি, জামালপুর খামারের শতভাগ প্রাকৃতিক কোরবানির গরু, ছাগল, দুম্বা, দাম বা মাংসের হিসাব জানতে আমাকে প্রশ্ন করুন।'
        : 'Assalamu Alaikum! I am the Ohee Agro AI Assistant. Ask me about our 100% natural cattle, goats, Dumba, live weights, pricing, or Qurbani share guidance from our Tarakandi, Jamalpur farm.',
    matchedAnimals: [],
    modelUsed: 'gemini-3.8-flash',
  };
}
