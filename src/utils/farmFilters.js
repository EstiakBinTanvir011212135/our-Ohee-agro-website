import { FARM_CONTACT } from '../data/farmData';
import { formatPrice, formatWeight } from './formatters';

export function filterCattleList(
  cattleList,
  {
    search = '',
    breed = 'all',
    weightRange = 'all',
    budget = 'all',
    availableOnly = false,
    sortBy = 'default',
  } = {}
) {
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = cattleList.filter((item) => {
    if (availableOnly && !item.available) {
      return false;
    }

    if (breed !== 'all' && item.breedKey !== breed) {
      return false;
    }

    if (weightRange === '200-300' && (item.liveWeightKg < 200 || item.liveWeightKg > 300)) {
      return false;
    }
    if (weightRange === '300-450' && (item.liveWeightKg <= 300 || item.liveWeightKg > 450)) {
      return false;
    }
    if (weightRange === '450+' && item.liveWeightKg <= 450) {
      return false;
    }

    if (budget === 'under200' && item.priceBdt >= 200000) {
      return false;
    }
    if (budget === '200-275' && (item.priceBdt < 200000 || item.priceBdt > 275000)) {
      return false;
    }
    if (budget === 'above275' && item.priceBdt <= 275000) {
      return false;
    }

    if (normalizedSearch) {
      const searchable = [
        item.tag,
        item.rawTag,
        item.name?.bn,
        item.name?.en,
        item.breed?.bn,
        item.breed?.en,
        item.color?.bn,
        item.color?.en,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(normalizedSearch)) {
        return false;
      }
    }

    return true;
  });

  if (sortBy === 'price-asc') {
    return [...filtered].sort((a, b) => a.priceBdt - b.priceBdt);
  }
  if (sortBy === 'price-desc') {
    return [...filtered].sort((a, b) => b.priceBdt - a.priceBdt);
  }
  if (sortBy === 'weight-desc') {
    return [...filtered].sort((a, b) => b.liveWeightKg - a.liveWeightKg);
  }
  return filtered;
}

export function filterLivestockByCategory(livestockList, category = 'all') {
  if (category === 'all') {
    return livestockList;
  }
  return livestockList.filter((item) => item.category === category);
}

export function filterAndSortLivestock(
  livestockList,
  { category = 'all', search = '', availableOnly = false, sortBy = 'default' } = {}
) {
  const byCategory = filterLivestockByCategory(livestockList, category);
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = byCategory.filter((item) => {
    if (availableOnly && String(item.status).toLowerCase() !== 'available') {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    const searchable = [
      item.tagId,
      item.tag,
      item.rawTag,
      item.category,
      item.categoryLabel?.bn,
      item.categoryLabel?.en,
      item.name?.bn,
      item.name?.en,
      item.name_bn,
      item.name_en,
      item.breed?.bn,
      item.breed?.en,
      item.breed_bn,
      item.breed_en,
      item.color?.bn,
      item.color?.en,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return searchable.includes(normalizedSearch);
  });

  const getPrice = (item) => Number(item.priceBDT ?? item.priceBdt) || 0;
  const getWeight = (item) => Number(item.liveWeightKg) || 0;

  if (sortBy === 'price-asc') {
    return [...filtered].sort((a, b) => getPrice(a) - getPrice(b));
  }
  if (sortBy === 'price-desc') {
    return [...filtered].sort((a, b) => getPrice(b) - getPrice(a));
  }
  if (sortBy === 'weight-desc') {
    return [...filtered].sort((a, b) => getWeight(b) - getWeight(a));
  }
  if (sortBy === 'weight-asc') {
    return [...filtered].sort((a, b) => getWeight(a) - getWeight(b));
  }
  return filtered;
}

export function buildCattleInquiryMessage(cattle, language = 'bn', { hideWeight = false } = {}) {
  const weightText = hideWeight
    ? language === 'bn'
      ? 'কনটেস্টের জন্য গোপন'
      : 'Masked for Contest'
    : formatWeight(cattle.liveWeightKg, language);
  const priceText = formatPrice(cattle.priceBdt, language);

  if (language === 'bn') {
    return `আসসালামু আলাইকুম ওহি অ্যাগ্রো! আমি কোরবানির গরু ${cattle.tag} (${cattle.name.bn}, জাত: ${cattle.breed.bn}, লাইভ ওজন: ${weightText}, মূল্য: ${priceText}) বুকিং করতে আগ্রহী। অনুগ্রহ করে বিস্তারিত জানাবেন।`;
  }

  return `Assalamu Alaikum Ohee Agro! I would like to book Qurbani cattle ${cattle.tag} (${cattle.name.en}, Breed: ${cattle.breed.en}, Live Weight: ${weightText}, Price: ${priceText}). Please share the next steps.`;
}

export function buildLivestockInquiryMessage(animal, language = 'bn', { hideWeight = false } = {}) {
  const weightText = hideWeight
    ? language === 'bn'
      ? 'কনটেস্টের জন্য গোপন'
      : 'Masked for Contest'
    : formatWeight(animal.liveWeightKg, language);
  const priceText = formatPrice(animal.priceBDT ?? animal.priceBdt, language);
  const tagText = animal.tagId || animal.tag;
  const nameText = animal.name?.[language] || animal[`name_${language}`] || animal.name_en;
  const breedText = animal.breed?.[language] || animal[`breed_${language}`] || animal.breed_en;
  const categoryText = animal.categoryLabel?.[language] || animal.category;

  if (language === 'bn') {
    return `আসসালামু আলাইকুম ওহি অ্যাগ্রো! আমি ${categoryText} ${tagText} (${nameText}, জাত: ${breedText}, লাইভ ওজন: ${weightText}, মূল্য: ${priceText}) বুকিং করতে আগ্রহী। অনুগ্রহ করে বিস্তারিত ও লাইভ ভিডিও কলের তথ্য জানাবেন।`;
  }

  return `Assalamu Alaikum Ohee Agro! I would like to book ${categoryText} ${tagText} (${nameText}, Breed: ${breedText}, Live Weight: ${weightText}, Price: ${priceText}). Please share availability & live preview details.`;
}

export function buildFarmVisitMessage(
  { name = '', phone = '', date = '', purposeLabel = '', notes = '' } = {},
  language = 'bn'
) {
  const cleanName = name.trim();
  const cleanPhone = phone.trim();
  const cleanDate = date.trim();
  const cleanPurpose = purposeLabel.trim();
  const cleanNotes = notes.trim();

  if (language === 'bn') {
    const parts = ['আসসালামু আলাইকুম ওহি অ্যাগ্রো! আমি খামার পরিদর্শন / কোরবানি বুকিংয়ের জন্য অনুরোধ পাঠাচ্ছি:'];
    if (cleanName) parts.push(`নাম: ${cleanName}`);
    if (cleanPhone) parts.push(`ফোন: ${cleanPhone}`);
    if (cleanDate) parts.push(`পছন্দের তারিখ: ${cleanDate}`);
    if (cleanPurpose) parts.push(`উদ্দেশ্য: ${cleanPurpose}`);
    if (cleanNotes) parts.push(`অতিরিক্ত তথ্য: ${cleanNotes}`);
    return parts.join('\n');
  }

  const parts = ['Assalamu Alaikum Ohee Agro! I would like to schedule a farm visit / livestock inquiry:'];
  if (cleanName) parts.push(`Name: ${cleanName}`);
  if (cleanPhone) parts.push(`Phone: ${cleanPhone}`);
  if (cleanDate) parts.push(`Preferred Date: ${cleanDate}`);
  if (cleanPurpose) parts.push(`Purpose: ${cleanPurpose}`);
  if (cleanNotes) parts.push(`Notes: ${cleanNotes}`);
  return parts.join('\n');
}

export function buildWhatsAppLink(message, whatsappNumber = FARM_CONTACT.whatsappNumber) {
  const cleanNumber = String(whatsappNumber || FARM_CONTACT.whatsappNumber).replace(/[^\d]/g, '');
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}
