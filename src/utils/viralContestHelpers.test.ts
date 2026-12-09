import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnimalDeepLinkUrl,
  findAnimalByTag,
  getCountdownParts,
  isWeightHiddenForAnimal,
  normalizeAnimalTag,
  parseDeepLinkAnimalTag,
  sortContestLeaderboard,
} from './viralContestHelpers';
import { INITIAL_CATTLE_LIST, INITIAL_OTHER_LIVESTOCK } from '../context/StoreContext';

test('normalizeAnimalTag normalizes hashes and case', () => {
  assert.equal(normalizeAnimalTag('oa-101'), '#OA-101');
  assert.equal(normalizeAnimalTag(' #OA-L207 '), '#OA-L207');
  assert.equal(normalizeAnimalTag(''), '');
});

test('parseDeepLinkAnimalTag parses query params and OA hashes cleanly', () => {
  assert.equal(parseDeepLinkAnimalTag('?animal=OA-104', ''), '#OA-104');
  assert.equal(parseDeepLinkAnimalTag('?animal=%23oa-l207', ''), '#OA-L207');
  assert.equal(parseDeepLinkAnimalTag('', '#OA-101'), '#OA-101');
  assert.equal(parseDeepLinkAnimalTag('', '#cattle'), null);
  assert.equal(parseDeepLinkAnimalTag('?foo=bar', '#about'), null);
});

test('buildAnimalDeepLinkUrl encodes clean deep-link URL', () => {
  assert.equal(
    buildAnimalDeepLinkUrl('#OA-101', 'https://oheeagro.com/'),
    'https://oheeagro.com/?animal=OA-101'
  );
});

test('findAnimalByTag locates cattle and exotic livestock accurately', () => {
  const cattleMatch = findAnimalByTag('OA-104', INITIAL_CATTLE_LIST, INITIAL_OTHER_LIVESTOCK);
  assert.ok(cattleMatch);
  assert.equal(cattleMatch.kind, 'cattle');
  assert.equal(cattleMatch.animal.tag, '#OA-104');

  const camelMatch = findAnimalByTag('#oa-l207', INITIAL_CATTLE_LIST, INITIAL_OTHER_LIVESTOCK);
  assert.ok(camelMatch);
  assert.equal(camelMatch.kind, 'livestock');
  assert.equal(camelMatch.animal.tagId, '#OA-L207');

  assert.equal(findAnimalByTag('OA-999', INITIAL_CATTLE_LIST, INITIAL_OTHER_LIVESTOCK), null);
});

test('isWeightHiddenForAnimal masks only active contest animal when hideExactWeight is enabled', () => {
  const activeConfig = {
    isActive: true,
    hideExactWeight: true,
    featuredAnimalTag: '#OA-L207',
  };
  assert.equal(isWeightHiddenForAnimal('OA-L207', activeConfig), true);
  assert.equal(isWeightHiddenForAnimal('#OA-101', activeConfig), false);
  assert.equal(isWeightHiddenForAnimal('#OA-L207', { ...activeConfig, hideExactWeight: false }), false);
  assert.equal(isWeightHiddenForAnimal('#OA-L207', { ...activeConfig, isActive: false }), false);
});

test('getCountdownParts breaks down remaining time and detects expiry', () => {
  const now = Date.parse('2026-12-07T12:00:00Z');
  const future = '2026-12-10T14:05:30Z';
  const parts = getCountdownParts(future, now);
  assert.equal(parts.expired, false);
  assert.equal(parts.days, 3);
  assert.equal(parts.hours, 2);
  assert.equal(parts.minutes, 5);
  assert.equal(parts.seconds, 30);

  const expired = getCountdownParts('2026-12-07T11:59:00Z', now);
  assert.equal(expired.expired, true);
  assert.equal(expired.days, 0);
});

test('sortContestLeaderboard ranks closest weight guesses first with earliest-time tie-breaker', () => {
  const entries = [
    { id: '1', customerName: 'Late Tie', customerPhone: '017', guessedWeightKg: 685, submittedAt: '2026-12-07T10:05:00Z' },
    { id: '2', customerName: 'Far Guess', customerPhone: '018', guessedWeightKg: 650, submittedAt: '2026-12-07T09:00:00Z' },
    { id: '3', customerName: 'Winner', customerPhone: '019', guessedWeightKg: 681, submittedAt: '2026-12-07T10:02:00Z' },
    { id: '4', customerName: 'Early Tie', customerPhone: '016', guessedWeightKg: 675, submittedAt: '2026-12-07T09:30:00Z' },
  ];

  const sorted = sortContestLeaderboard(entries, 680);
  assert.equal(sorted[0].customerName, 'Winner');
  assert.equal(sorted[0].diffKg, 1);
  assert.equal(sorted[0].rank, 1);

  assert.equal(sorted[1].customerName, 'Early Tie');
  assert.equal(sorted[1].diffKg, 5);

  assert.equal(sorted[2].customerName, 'Late Tie');
  assert.equal(sorted[2].diffKg, 5);

  assert.equal(sorted[3].customerName, 'Far Guess');
  assert.equal(sorted[3].diffKg, 30);
});
