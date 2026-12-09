import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQurbaniBreakdownMessage,
  buildVideoCallScheduleMessage,
  calculateQurbaniBreakdown,
  clampShareCount,
  clampYieldPercent,
} from './qurbaniCalculator';

test('clampYieldPercent and clampShareCount bound invalid inputs safely', () => {
  assert.equal(clampYieldPercent(40, 'cattle'), 55);
  assert.equal(clampYieldPercent(75, 'cattle'), 60);
  assert.equal(clampYieldPercent('bad', 'goat'), 56);
  assert.equal(clampShareCount(0), 1);
  assert.equal(clampShareCount(12), 7);
  assert.equal(clampShareCount(5), 5);
});

test('calculateQurbaniBreakdown computes 58% meat yield, 3-way Sunnah split, and 7-share cost', () => {
  const res = calculateQurbaniBreakdown({
    liveWeightKg: 400,
    totalPriceBDT: 245000,
    animalType: 'cattle',
    yieldPercent: 58,
    shares: 7,
  });

  assert.equal(res.totalMeatKg, 232);
  assert.equal(res.familyShareKg, 77.3);
  assert.equal(res.relativesShareKg, 77.3);
  assert.equal(res.needyShareKg, 77.3);
  assert.equal(res.pricePerShareBDT, 35000);
  assert.equal(res.meatPerShareKg, 33.1);
  assert.equal(res.shareFamilyKg, 11);
});

test('calculateQurbaniBreakdown supports single-share goat/dumba/garol calculation', () => {
  const res = calculateQurbaniBreakdown({
    liveWeightKg: 80,
    totalPriceBDT: 185000,
    animalType: 'dumba',
    yieldPercent: 57,
    shares: 1,
  });

  assert.equal(res.supportsSevenShares, false);
  assert.equal(res.totalMeatKg, 45.6);
  assert.equal(res.familyShareKg, 15.2);
  assert.equal(res.pricePerShareBDT, 185000);
  assert.equal(res.meatPerShareKg, 45.6);
});

test('buildQurbaniBreakdownMessage formats BN and EN WhatsApp share summaries', () => {
  const breakdown = calculateQurbaniBreakdown({
    liveWeightKg: 350,
    totalPriceBDT: 210000,
    animalType: 'cattle',
    yieldPercent: 58,
    shares: 7,
  });

  const bn = buildQurbaniBreakdownMessage({
    animalTag: '#OA-103',
    animalName: 'সোনালি শাহীওয়াল যুবরাজ',
    breakdown,
    language: 'bn',
  });
  assert.ok(bn.includes('#OA-103'));
  assert.ok(bn.includes('৭ ভাগা'));
  assert.ok(bn.includes('৳৩০,০০০'));

  const en = buildQurbaniBreakdownMessage({
    animalTag: '#OA-103',
    animalName: 'Golden Sahiwal Prince',
    breakdown,
    language: 'en',
  });
  assert.ok(en.includes('#OA-103'));
  assert.ok(en.includes('7 Shares'));
  assert.ok(en.includes('৳30,000'));
});

test('buildVideoCallScheduleMessage formats Tag ID and slot in Bangla and English', () => {
  const bn = buildVideoCallScheduleMessage({
    tagId: '#OA-L205',
    animalName: 'তুর্কি ফ্যাট-টেইলড দুম্বা',
    dayLabel: 'আজ',
    slotLabel: 'বিকাল (৩:০০টা – ৬:০০টা)',
    language: 'bn',
  });
  assert.ok(bn.includes('[#OA-L205]'));
  assert.ok(bn.includes('লাইভ ভিডিও কলে'));

  const en = buildVideoCallScheduleMessage({
    tagId: '#OA-101',
    animalName: 'Chestnut Deshi Bull',
    dayLabel: 'Tomorrow',
    slotLabel: 'Morning (10 AM – 1 PM)',
    language: 'en',
  });
  assert.ok(en.includes('[#OA-101]'));
  assert.ok(en.includes('Video Call'));
});
