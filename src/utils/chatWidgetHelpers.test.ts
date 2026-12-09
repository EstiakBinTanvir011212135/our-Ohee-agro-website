import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUICK_SUGGESTION_CHIPS,
  buildMiniCardWhatsAppUrl,
  getInitialAssistantMessage,
} from './chatWidgetHelpers';

test('QUICK_SUGGESTION_CHIPS contains all 4 required bilingual prompts', () => {
  assert.equal(QUICK_SUGGESTION_CHIPS.length, 4);
  assert.equal(QUICK_SUGGESTION_CHIPS[0].bn, '১.৫ লক্ষ টাকার মধ্যে গরু দেখান');
  assert.equal(QUICK_SUGGESTION_CHIPS[1].bn, 'দুম্বা ও ছাগল কী কী আছে?');
  assert.equal(QUICK_SUGGESTION_CHIPS[2].bn, 'কোরবানির মাংস হিসাব ও নিয়ম');
  assert.equal(QUICK_SUGGESTION_CHIPS[3].bn, 'লাইভ ভিডিও কল ও বুকিং');
});

test('buildMiniCardWhatsAppUrl pre-fills Tag ID, Name, Price, and masks contest weights', () => {
  const url = buildMiniCardWhatsAppUrl({
    tagId: '#OA-101',
    name: { bn: 'সুলতান', en: 'Sultan' },
    liveWeightKg: 420,
    priceBdt: 265000,
  }, 'en');

  assert.ok(url.startsWith('https://wa.me/8801727507778?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(decoded.includes('#OA-101'));
  assert.ok(decoded.includes('Sultan'));
  assert.ok(decoded.includes('2,65,000'));
  assert.ok(decoded.includes('420 kg'));

  const secretUrl = buildMiniCardWhatsAppUrl({
    tagId: '#OA-L207',
    name: { bn: 'দুম্বা', en: 'Turkish Dumba' },
    liveWeightKg: 'HIDDEN_FOR_CONTEST',
    priceBdt: 135000,
  }, 'bn');
  const decodedSecret = decodeURIComponent(secretUrl.split('?text=')[1]);
  assert.ok(decodedSecret.includes('#OA-L207'));
  assert.ok(decodedSecret.includes('কনটেস্টের জন্য গোপন'));
});

test('getInitialAssistantMessage returns localized welcome copy', () => {
  const bn = getInitialAssistantMessage('bn');
  const en = getInitialAssistantMessage('en');
  assert.ok(bn.text.includes('ওহি অ্যাগ্রো'));
  assert.ok(en.text.includes('Ohee Agro AI Assistant'));
});
