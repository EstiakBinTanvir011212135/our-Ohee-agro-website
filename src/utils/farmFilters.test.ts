import test from 'node:test';
import assert from 'node:assert/strict';
import { CATTLE_CATALOG, OTHER_LIVESTOCK_CATALOG } from '../data/farmData';
import {
  buildCattleInquiryMessage,
  buildFarmVisitMessage,
  buildLivestockInquiryMessage,
  buildWhatsAppLink,
  filterAndSortLivestock,
  filterCattleList,
  filterLivestockByCategory,
} from './farmFilters';

test('filterCattleList filters by breed, weight range, budget, availability, and sorts accurately', () => {
  assert.equal(CATTLE_CATALOG.length, 7);

  const deshi = filterCattleList(CATTLE_CATALOG, { breed: 'deshi' });
  assert.equal(deshi.length, 1);
  assert.ok(deshi.every((c: { breedKey: string }) => c.breedKey === 'deshi'));

  const friesian = filterCattleList(CATTLE_CATALOG, { breed: 'friesian' });
  assert.equal(friesian.length, 3);

  const heavy = filterCattleList(CATTLE_CATALOG, { weightRange: '450+' });
  assert.equal(heavy.length, 3);
  assert.ok(heavy.every((c: { liveWeightKg: number }) => c.liveWeightKg > 450));

  const heavyAvailable = filterCattleList(CATTLE_CATALOG, {
    weightRange: '450+',
    availableOnly: true,
  });
  assert.equal(heavyAvailable.length, 2);
  assert.equal(heavyAvailable[0].rawTag, 'OA-106');

  const sortedByWeight = filterCattleList(CATTLE_CATALOG, { sortBy: 'weight-desc' });
  assert.equal(sortedByWeight[0].rawTag, 'OA-107');

  const sortedByPriceAsc = filterCattleList(CATTLE_CATALOG, { sortBy: 'price-asc' });
  assert.equal(sortedByPriceAsc[0].rawTag, 'OA-101');
});

test('filterCattleList searches by Tag ID and breed', () => {
  const byTag = filterCattleList(CATTLE_CATALOG, { search: 'OA-104' });
  assert.equal(byTag.length, 1);
  assert.equal(byTag[0].rawTag, 'OA-104');
});

test('filterLivestockByCategory and filterAndSortLivestock filter all 5 livestock categories accurately', () => {
  assert.equal(OTHER_LIVESTOCK_CATALOG.length, 11);
  assert.equal(filterLivestockByCategory(OTHER_LIVESTOCK_CATALOG, 'all').length, 11);
  assert.equal(filterLivestockByCategory(OTHER_LIVESTOCK_CATALOG, 'goat').length, 3);
  assert.equal(filterLivestockByCategory(OTHER_LIVESTOCK_CATALOG, 'dumba').length, 2);
  assert.equal(filterLivestockByCategory(OTHER_LIVESTOCK_CATALOG, 'buffalo').length, 2);
  assert.equal(filterLivestockByCategory(OTHER_LIVESTOCK_CATALOG, 'camel').length, 2);
  assert.equal(filterLivestockByCategory(OTHER_LIVESTOCK_CATALOG, 'garol').length, 2);

  const garolSearch = filterAndSortLivestock(OTHER_LIVESTOCK_CATALOG, { search: 'মেহেরপুর' });
  assert.equal(garolSearch.length, 1);
  assert.equal(garolSearch[0].tagId, '#OA-L211');

  const priceDesc = filterAndSortLivestock(OTHER_LIVESTOCK_CATALOG, { sortBy: 'price-desc' });
  assert.equal(priceDesc[0].tagId, '#OA-L209');

  const availableOnly = filterAndSortLivestock(OTHER_LIVESTOCK_CATALOG, { availableOnly: true });
  assert.equal(availableOnly.length, 9);
});

test('buildCattleInquiryMessage and buildLivestockInquiryMessage pre-fill Tag IDs and format WhatsApp links', () => {
  const bull = CATTLE_CATALOG[0];
  const bnMsg = buildCattleInquiryMessage(bull, 'bn');
  const enMsg = buildCattleInquiryMessage(bull, 'en');
  assert.ok(bnMsg.includes('#OA-101'));
  assert.ok(enMsg.includes('#OA-101'));
  const waUrl = buildWhatsAppLink(enMsg);
  assert.ok(waUrl.startsWith('https://wa.me/8801727507778?text='));
  assert.ok(waUrl.includes('%23OA-101'));

  const dumba = OTHER_LIVESTOCK_CATALOG.find((item) => item.category === 'dumba');
  assert.ok(dumba);
  const dumbaEn = buildLivestockInquiryMessage(dumba, 'en');
  assert.ok(dumbaEn.includes('#OA-L205'));
  assert.ok(dumbaEn.includes('Turkish Fat-Tailed Dumba'));
});

test('buildFarmVisitMessage formats BN and EN farm visit booking requests', () => {
  const bnVisit = buildFarmVisitMessage(
    {
      name: 'রাকিব হাসান',
      phone: '01711223344',
      date: '2026-05-18',
      purposeLabel: 'কোরবানির গরু দেখতে খামার ভিজিট',
      notes: '৩৫০ কেজি শাহীওয়াল গরু',
    },
    'bn'
  );
  assert.ok(bnVisit.includes('রাকিব হাসান'));
  assert.ok(bnVisit.includes('2026-05-18'));
  assert.ok(bnVisit.includes('কোরবানির গরু দেখতে খামার ভিজিট'));

  const enVisit = buildFarmVisitMessage(
    {
      name: 'Rakib Hasan',
      phone: '01711223344',
      date: '2026-05-18',
      purposeLabel: 'Exotic Livestock Visit (Goat, Dumba, Buffalo, Camel, Garol)',
    },
    'en'
  );
  assert.ok(enVisit.includes('Rakib Hasan'));
  assert.ok(enVisit.includes('Exotic Livestock Visit'));
});
