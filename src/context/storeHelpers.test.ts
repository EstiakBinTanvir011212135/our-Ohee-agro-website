import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_SITE_CONFIG,
  getInitialCattleCatalog,
  getInitialOtherLivestockCatalog,
  getNextCattleStatus,
  getNextLivestockStatus,
  normalizeCattleRecord,
  normalizeInquiryStatus,
  normalizeLivestockRecord,
  normalizeSiteConfig,
} from './storeHelpers';
import { buildWhatsAppLink } from '../utils/farmFilters';

test('normalizeCattleRecord supports flat bilingual Admin fields and status sync', () => {
  const bull = normalizeCattleRecord({
    rawTag: 'OA-201',
    name_bn: 'সুলতান লাল ষাঁড়',
    name_en: 'Sultan Red Bull',
    breedKey: 'sahiwal',
    breed_bn: 'শাহীওয়াল',
    breed_en: 'Sahiwal',
    teeth_bn: '৪ দাঁত',
    teeth_en: '4 Teeth',
    color_bn: 'লাল',
    color_en: 'Red',
    liveWeightKg: 490,
    priceBdt: 285000,
    status: 'sold',
  });

  assert.equal(bull.tag, '#OA-201');
  assert.equal(bull.name.bn, 'সুলতান লাল ষাঁড়');
  assert.equal(bull.name.en, 'Sultan Red Bull');
  assert.equal(bull.breed.bn, 'শাহীওয়াল');
  assert.equal(bull.breed.en, 'Sahiwal');
  assert.equal(bull.status, 'sold');
  assert.equal(bull.available, false);
});

test('getNextCattleStatus and getNextLivestockStatus cycle statuses cleanly', () => {
  assert.equal(getNextCattleStatus('available'), 'booked');
  assert.equal(getNextCattleStatus('booked'), 'sold');
  assert.equal(getNextCattleStatus('sold'), 'available');

  assert.equal(getNextLivestockStatus('Available'), 'Booked');
  assert.equal(getNextLivestockStatus('Booked'), 'Sold');
  assert.equal(getNextLivestockStatus('Sold'), 'Available');
});

test('normalizeLivestockRecord normalizes flat bilingual goat/dumba/buffalo/camel/garol fields cleanly', () => {
  const dumba = normalizeLivestockRecord({
    tagId: 'OA-L299',
    category: 'dumba',
    name_bn: 'রয়েল তুর্কি দুম্বা',
    name_en: 'Royal Turkish Dumba',
    breed_bn: 'তুর্কি দুম্বা',
    breed_en: 'Turkish Dumba',
    liveWeightKg: 88,
    teeth_bn: '৪ দাঁত',
    teeth_en: '4 Teeth',
    color_bn: 'সাদা',
    color_en: 'White',
    priceBDT: 195000,
    status: 'Booked',
    healthNote_bn: 'ভ্যাকসিন সম্পন্ন',
    healthNote_en: 'Vaccinated',
  });

  assert.equal(dumba.tagId, '#OA-L299');
  assert.equal(dumba.category, 'dumba');
  assert.equal(dumba.categoryLabel.bn, 'দুম্বা');
  assert.equal(dumba.name.bn, 'রয়েল তুর্কি দুম্বা');
  assert.equal(dumba.name.en, 'Royal Turkish Dumba');
  assert.equal(dumba.priceBDT, 195000);
  assert.equal(dumba.status, 'Booked');
  assert.equal(dumba.available, false);
});

test('normalizeSiteConfig updates whatsappUrl, announcement bar, and bilingual hero copy safely', () => {
  const updated = normalizeSiteConfig(INITIAL_SITE_CONFIG, {
    whatsappNumber: '+880 1811-998877',
    facebookUrl: 'https://www.facebook.com/OheeAgroOfficial',
    heroTitle_bn: 'নতুন বাংলা হিরো শিরোনাম',
    heroTitle_en: 'Updated English Hero Headline',
    announcementText_bn: 'নতুন ঘোষণা বার্তা',
    announcementText_en: 'New Announcement Text',
    announcementEnabled: false,
  });

  assert.equal(updated.whatsappNumber, '8801811998877');
  assert.equal(updated.whatsappUrl, 'https://wa.me/8801811998877');
  assert.equal(updated.heroTitle.bn, 'নতুন বাংলা হিরো শিরোনাম');
  assert.equal(updated.heroTitle.en, 'Updated English Hero Headline');
  assert.equal(updated.announcementText.bn, 'নতুন ঘোষণা বার্তা');
  assert.equal(updated.announcementText.en, 'New Announcement Text');
  assert.equal(updated.announcementEnabled, false);
  assert.ok(buildWhatsAppLink('Hello', updated.whatsappNumber).startsWith('https://wa.me/8801811998877?text='));
});

test('normalizeInquiryStatus maps legacy and new statuses cleanly', () => {
  assert.equal(normalizeInquiryStatus('pending'), 'new');
  assert.equal(normalizeInquiryStatus('new'), 'new');
  assert.equal(normalizeInquiryStatus('contacted'), 'contacted');
  assert.equal(normalizeInquiryStatus('completed'), 'confirmed');
  assert.equal(normalizeInquiryStatus('confirmed'), 'confirmed');
});

test('initial seeded cattle & other livestock catalogs normalize cleanly with zero duplicate images', () => {
  const cattle = getInitialCattleCatalog();
  const livestock = getInitialOtherLivestockCatalog();
  assert.equal(cattle.length, 7);
  assert.equal(livestock.length, 11);
  assert.equal(new Set(cattle.map((c) => c.image)).size, cattle.length);
  assert.equal(new Set(livestock.map((item) => item.image)).size, livestock.length);
  assert.ok(cattle.every((c) => c.status === 'available' || c.status === 'booked'));
  assert.ok(
    livestock.every(
      (item) =>
        item.status === 'Available' || item.status === 'Booked' || item.status === 'Sold'
    )
  );
});
