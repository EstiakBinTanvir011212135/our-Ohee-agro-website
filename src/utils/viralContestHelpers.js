/**
 * Pure helper utilities for deep-linked animal URLs, QR tag URL generation,
 * countdown calculations, hidden-weight masking, and closest-weight contest leaderboard sorting.
 */

/**
 * Normalize an animal tag string to uppercase `#OA-...` form.
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function normalizeAnimalTag(value) {
  const cleaned = String(value || '')
    .trim()
    .replace(/^#+/, '')
    .toUpperCase();
  return cleaned ? `#${cleaned}` : '';
}

/**
 * Extract raw tag string without leading `#` (e.g. `OA-101`).
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function stripTagHash(value) {
  return String(value || '')
    .trim()
    .replace(/^#+/, '')
    .toUpperCase();
}

/**
 * Parse `?animal=OA-101` or `#OA-101` from browser URL search/hash strings.
 * Returns normalized `#OA-...` or null when no valid animal deep link is present.
 * @param {string} [search='']
 * @param {string} [hash='']
 * @returns {string | null}
 */
export function parseDeepLinkAnimalTag(search = '', hash = '') {
  try {
    if (search) {
      const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
      const animalParam = params.get('animal');
      if (animalParam && animalParam.trim()) {
        const normalized = normalizeAnimalTag(decodeURIComponent(animalParam));
        if (normalized) return normalized;
      }
    }
  } catch {
    // Fallback cleanly if query parsing fails
  }

  const cleanHash = String(hash || '').trim().replace(/^#+/, '');
  if (/^OA-/i.test(cleanHash)) {
    return `#${cleanHash.toUpperCase()}`;
  }
  return null;
}

/**
 * Build the deep-link URL for a specific animal tag (`?animal=OA-101`).
 * @param {string} tagValue
 * @param {string} [origin='https://oheeagro.com']
 * @returns {string}
 */
export function buildAnimalDeepLinkUrl(tagValue, origin = 'https://oheeagro.com') {
  const rawTag = stripTagHash(tagValue) || 'OA-101';
  const cleanOrigin = String(origin || 'https://oheeagro.com').replace(/\/+$/, '');
  return `${cleanOrigin}/?animal=${encodeURIComponent(rawTag)}`;
}

/**
 * Locate an animal record by tag across cattleList and otherLivestock.
 * @param {string | null | undefined} tagValue
 * @param {Array<any>} [cattleList=[]]
 * @param {Array<any>} [otherLivestock=[]]
 * @returns {{ kind: 'cattle' | 'livestock', animal: any } | null}
 */
export function findAnimalByTag(tagValue, cattleList = [], otherLivestock = []) {
  const normalizedTarget = normalizeAnimalTag(tagValue);
  if (!normalizedTarget) return null;

  const matchedCattle = (cattleList || []).find(
    (item) => normalizeAnimalTag(item?.tag || item?.rawTag) === normalizedTarget
  );
  if (matchedCattle) {
    return { kind: 'cattle', animal: matchedCattle };
  }

  const matchedLivestock = (otherLivestock || []).find(
    (item) => normalizeAnimalTag(item?.tagId || item?.tag || item?.rawTag) === normalizedTarget
  );
  if (matchedLivestock) {
    return { kind: 'livestock', animal: matchedLivestock };
  }

  return null;
}

/**
 * Check whether an animal's exact live weight should be masked publicly
 * because it is the active Guess-the-Weight contest animal.
 * @param {string | null | undefined} animalTag
 * @param {{ isActive?: boolean, hideExactWeight?: boolean, featuredAnimalTag?: string } | null | undefined} contestConfig
 * @returns {boolean}
 */
export function isWeightHiddenForAnimal(animalTag, contestConfig) {
  if (!contestConfig?.isActive || !contestConfig?.hideExactWeight) {
    return false;
  }
  const normalizedAnimal = normalizeAnimalTag(animalTag);
  const normalizedFeatured = normalizeAnimalTag(contestConfig.featuredAnimalTag);
  return Boolean(normalizedAnimal && normalizedFeatured && normalizedAnimal === normalizedFeatured);
}

/**
 * Compute live countdown segments from a target ISO timestamp.
 * @param {string} deadlineIso
 * @param {number} [nowMs=Date.now()]
 * @returns {{ expired: boolean, days: number, hours: number, minutes: number, seconds: number }}
 */
export function getCountdownParts(deadlineIso, nowMs = Date.now()) {
  const targetMs = Date.parse(deadlineIso);
  if (!Number.isFinite(targetMs)) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { expired: false, days, hours, minutes, seconds };
}

/**
 * Sort contest guesses by closest absolute distance to actualWeightKg.
 * Exact ties break by earliest submission timestamp.
 * @param {Array<{ id: string, customerName: string, customerPhone: string, guessedWeightKg: number, animalTag?: string, submittedAt?: string }>} [entries=[]]
 * @param {number} [actualWeightKg=0]
 * @returns {Array<any>}
 */
export function sortContestLeaderboard(entries = [], actualWeightKg = 0) {
  const actual = Number(actualWeightKg) || 0;
  return [...(entries || [])]
    .map((entry) => {
      const guess = Number(entry?.guessedWeightKg) || 0;
      const diffKg = Number(Math.abs(guess - actual).toFixed(2));
      return {
        ...entry,
        guessedWeightKg: guess,
        diffKg,
        isExactMatch: diffKg === 0 && actual > 0,
      };
    })
    .sort((a, b) => {
      if (a.diffKg !== b.diffKg) {
        return a.diffKg - b.diffKg;
      }
      const timeA = Date.parse(a.submittedAt || '') || 0;
      const timeB = Date.parse(b.submittedAt || '') || 0;
      return timeA - timeB;
    })
    .map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
}
