import test from 'node:test';
import assert from 'node:assert/strict';
import { OHEE_AGRO_KNOWLEDGE_BASE, analyzeUserQuery, retrieveRelevantContext } from './oheeAgroRAG';
import {
  INITIAL_CONTEST_CONFIG,
  INITIAL_SITE_CONFIG,
  getInitialCattleCatalog,
  getInitialOtherLivestockCatalog,
} from '../context/storeHelpers';

function createLiveStoreSnapshot(overrides = {}) {
  return {
    cattle: getInitialCattleCatalog(),
    otherLivestock: getInitialOtherLivestockCatalog(),
    farmConfig: INITIAL_SITE_CONFIG,
    contestConfig: INITIAL_CONTEST_CONFIG,
    ...overrides,
  };
}

test('OHEE_AGRO_KNOWLEDGE_BASE contains exact verified contacts and farm facts', () => {
  assert.equal(OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.displayPhone, '+880 1727-507778');
  assert.equal(OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.whatsappUrl, 'https://wa.me/8801727507778');
  assert.equal(OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.email, 'binohee0@gmail.com');
  assert.equal(OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.facebookPage, 'https://www.facebook.com/oheeagro/');
  assert.equal(OHEE_AGRO_KNOWLEDGE_BASE.officialContacts.messengerUrl, 'https://m.me/oheeagro');
  assert.equal(OHEE_AGRO_KNOWLEDGE_BASE.location.shortEn, 'Tarakandi, Jamalpur');
});

test('retrieveRelevantContext retrieves exact Tag ID across cattle and other livestock', () => {
  const store = createLiveStoreSnapshot();

  const bullResult = retrieveRelevantContext('Tell me price and weight of #OA-104', store);
  assert.equal(bullResult.matchedAnimals[0].tagId, '#OA-104');
  assert.equal(bullResult.matchedAnimals[0].priceBdt, 248000);
  assert.equal(bullResult.matchedAnimals[0].liveWeightKg, 425);
  assert.equal(bullResult.matchedAnimals[0].status, 'Available');

  const dumbaResult = retrieveRelevantContext('oa-l205 dumba dam koto', store);
  assert.equal(dumbaResult.matchedAnimals[0].tagId, '#OA-L205');
  assert.equal(dumbaResult.matchedAnimals[0].species.key, 'dumba');
  assert.equal(dumbaResult.matchedAnimals[0].priceBdt, 185000);
});

test('retrieveRelevantContext parses Bangla, Banglish, and English species, color, weight & budget filters', () => {
  const store = createLiveStoreSnapshot();

  const redUnder250 = retrieveRelevantContext('২.৫ লাখের নিচে লাল শাহীওয়াল গরু', store);
  assert.ok(redUnder250.matchedAnimals.length >= 1);
  assert.ok(
    redUnder250.matchedAnimals.every(
      (a) => a.species.key === 'cattle' && a.priceBdt <= 250000
    )
  );

  const blackWhiteFriesian = retrieveRelevantContext('sada kalo friesian goru 500 kg er beshi', store);
  assert.ok(blackWhiteFriesian.matchedAnimals.length >= 1);
  assert.ok(blackWhiteFriesian.matchedAnimals.some((a) => a.tagId === '#OA-106' || a.tagId === '#OA-107'));

  const goatQuery = retrieveRelevantContext('ব্ল্যাক বেঙ্গল ছাগল দাম কত?', store);
  assert.equal(goatQuery.matchedAnimals[0].tagId, '#OA-L201');
  assert.equal(goatQuery.matchedAnimals[0].species.key, 'goat');
});

test('retrieveRelevantContext masks Guess-the-Weight contest animal secret weight', () => {
  const store = createLiveStoreSnapshot();
  const contestResult = retrieveRelevantContext('details for #OA-L207', store);
  assert.equal(contestResult.matchedAnimals[0].tagId, '#OA-L207');
  assert.equal(contestResult.matchedAnimals[0].liveWeightKg, 'HIDDEN_FOR_CONTEST');
  assert.equal(contestResult.matchedAnimals[0].estimatedMeatKg, 'HIDDEN_FOR_CONTEST');
});

test('retrieveRelevantContext reflects live StoreContext updates from Admin Dashboard immediately', () => {
  const cattle = getInitialCattleCatalog();
  cattle[0] = {
    ...cattle[0],
    priceBdt: 165000,
    status: 'sold',
    available: false,
  };

  const store = createLiveStoreSnapshot({
    cattle,
    farmConfig: {
      ...INITIAL_SITE_CONFIG,
      phone: '+880 1727-507778',
      email: 'binohee0@gmail.com',
    },
  });

  const res = retrieveRelevantContext('#OA-101', store);
  assert.equal(res.matchedAnimals[0].priceBdt, 165000);
  assert.equal(res.matchedAnimals[0].status, 'Sold');
  assert.equal(res.inventorySummary.cattle.sold, 1);
});

test('analyzeUserQuery normalizes Bangla numerals and lakh units accurately', () => {
  const parsed = analyzeUserQuery('১.৫ থেকে ২.৫ লাখ টাকার মধ্যে ৩০০ থেকে ৪৫০ কেজি গরু');
  assert.deepEqual(parsed.budgetRangeBdt, { minBdt: 150000, maxBdt: 250000 });
  assert.deepEqual(parsed.weightRangeKg, { minKg: 300, maxKg: 450 });
  assert.ok(parsed.detectedSpecies.includes('cattle'));
});

test('retrieveRelevantContext diversifies top 3 matches across Dumba and Goat when both are asked', () => {
  const res = retrieveRelevantContext('দুম্বা ও ছাগল কী কী আছে?', undefined, { maxResults: 3 });
  const species = res.matchedAnimals.map((a) => a.species.key);
  assert.ok(species.includes('dumba'));
  assert.ok(species.includes('goat'));
});
