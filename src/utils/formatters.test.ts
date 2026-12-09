import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatLocalizedNumber,
  formatPrice,
  formatWeight,
  toBanglaDigits,
} from './formatters';
import { translations } from '../i18n/translations';

test('toBanglaDigits converts ASCII digits cleanly', () => {
  assert.equal(toBanglaDigits('2026'), '২০২৬');
  assert.equal(toBanglaDigits('OA-104'), 'OA-১০৪');
});

test('formatPrice formats currency in Bangla and English', () => {
  assert.equal(formatPrice(178000, 'bn'), '৳১,৭৮,০০০');
  assert.equal(formatPrice(178000, 'en'), '৳1,78,000');
});

test('formatWeight formats kg units in Bangla and English', () => {
  assert.equal(formatWeight(420, 'bn'), '৪২০ কেজি');
  assert.equal(formatWeight(420, 'en'), '420 kg');
});

test('formatLocalizedNumber handles non-numeric strings gracefully', () => {
  assert.equal(formatLocalizedNumber('120+', 'bn'), '১২০+');
  assert.equal(formatLocalizedNumber('120+', 'en'), '120+');
});

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, val] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(val)) {
      keys.push(`${path}[len=${val.length}]`);
      val.forEach((item, idx) => {
        if (item && typeof item === 'object') {
          keys.push(...collectKeys(item as Record<string, unknown>, `${path}[${idx}]`));
        }
      });
    } else if (val && typeof val === 'object') {
      keys.push(...collectKeys(val as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

test('translations bn and en have 100% key parity', () => {
  const bnKeys = collectKeys(translations.bn);
  const enKeys = collectKeys(translations.en);
  assert.deepEqual(bnKeys, enKeys);
});
