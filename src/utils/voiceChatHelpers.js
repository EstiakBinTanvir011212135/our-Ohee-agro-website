/**
 * Pure helper utilities for Ohee Agro's Web Speech API Voice Input & TTS output.
 * Kept DOM-free so they can be deterministically unit-tested via `node:test`.
 */

/**
 * Strip markdown formatting, raw URLs, hashtag symbols, emojis, and technical punctuation
 * so Text-to-Speech sounds natural and human-like in both Bangla and English.
 *
 * @param {string} rawText
 * @param {'bn' | 'en'} [fallbackLang='bn']
 * @returns {string}
 */
export function stripTextForSpeech(rawText = '', fallbackLang = 'bn') {
  let text = String(rawText || '');
  if (!text.trim()) return '';

  // Remove URLs completely (keep surrounding wording natural)
  text = text.replace(/https?:\/\/[^\s)]+/gi, '');

  // Convert markdown links [label](url) -> label
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // Remove markdown code fences and inline code backticks
  text = text.replace(/```[\s\S]*?```/g, ' ');
  text = text.replace(/`([^`]+)`/g, '$1');

  // Remove bold/italic markers and headings
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
  text = text.replace(/__([^_]+)__/g, '$1');
  text = text.replace(/[*_~]+/g, '');
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, '');

  // Clean list bullets
  text = text.replace(/^\s*[•\-–—]\s+/gm, '');

  // Strip emojis & decorative symbols
  text = text.replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}✨✅⚠️🐄🐐🐪🐃]/gu,
    ''
  );

  // Make tag IDs & BDT currency natural when spoken aloud
  const isBangla = /[\u0980-\u09FF]/.test(text) || fallbackLang === 'bn';
  text = text.replace(/#OA-([A-Z]?\d+)/gi, (_match, code) => `OA ${code}`);
  text = text.replace(/৳\s*([\d,০-৯]+)/g, (_match, amount) =>
    isBangla ? `${amount} টাকা` : `${amount} Taka`
  );

  // Collapse excess whitespace and newlines into clean pauses
  text = text
    .replace(/\r?\n+/g, '. ')
    .replace(/\s*\.\s*\./g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return text;
}

/**
 * Resolve the SpeechSynthesis / SpeechRecognition BCP-47 language tag.
 *
 * @param {'bn' | 'en'} siteLanguage
 * @param {string} [textSample='']
 * @returns {'bn-BD' | 'en-US'}
 */
export function resolveSpeechLanguageTag(siteLanguage = 'bn', textSample = '') {
  const sample = String(textSample || '').trim();
  if (/[\u0980-\u09FF]/.test(sample)) {
    return 'bn-BD';
  }
  if (sample && /[a-zA-Z]{3,}/.test(sample) && !/[\u0980-\u09FF]/.test(sample)) {
    // Respect English text if response is strictly English
    return 'en-US';
  }
  return siteLanguage === 'en' ? 'en-US' : 'bn-BD';
}

/**
 * Pick the best available SpeechSynthesisVoice for the target BCP-47 language tag.
 *
 * @param {Array<{ lang?: string, name?: string, localService?: boolean }>} voices
 * @param {'bn-BD' | 'en-US'} targetLang
 * @returns {any | null}
 */
export function pickPreferredSpeechVoice(voices = [], targetLang = 'bn-BD') {
  if (!Array.isArray(voices) || voices.length === 0) {
    return null;
  }

  const normalizedTarget = targetLang.toLowerCase();
  const baseLang = normalizedTarget.split('-')[0];

  const exactMatch = voices.find(
    (v) => String(v?.lang || '').toLowerCase() === normalizedTarget
  );
  if (exactMatch) return exactMatch;

  const prefixMatch = voices.find((v) =>
    String(v?.lang || '')
      .toLowerCase()
      .startsWith(baseLang)
  );
  if (prefixMatch) return prefixMatch;

  return null;
}

/**
 * Split longer speech text into browser-safe chunks (~180 chars on sentence boundaries)
 * so Chromium SpeechSynthesis never silently drops long utterances.
 *
 * @param {string} cleanedText
 * @param {number} [maxChunkLen=180]
 * @returns {Array<string>}
 */
export function splitSpeechIntoChunks(cleanedText = '', maxChunkLen = 180) {
  const clean = String(cleanedText || '').trim();
  if (!clean) return [];
  if (clean.length <= maxChunkLen) return [clean];

  const sentences = clean.split(/(?<=[।.!?])\s+/).filter(Boolean);
  const chunks = [];
  let buffer = '';

  for (const sentence of sentences) {
    if ((buffer + ' ' + sentence).trim().length <= maxChunkLen) {
      buffer = (buffer + ' ' + sentence).trim();
    } else {
      if (buffer) chunks.push(buffer);
      if (sentence.length <= maxChunkLen) {
        buffer = sentence;
      } else {
        // Hard wrap overly long run-on clauses on spaces
        const words = sentence.split(/\s+/);
        let wordBuf = '';
        for (const w of words) {
          if ((wordBuf + ' ' + w).trim().length <= maxChunkLen) {
            wordBuf = (wordBuf + ' ' + w).trim();
          } else {
            if (wordBuf) chunks.push(wordBuf);
            wordBuf = w;
          }
        }
        buffer = wordBuf;
      }
    }
  }
  if (buffer) chunks.push(buffer);

  return chunks;
}

/**
 * Detect Web Speech API capabilities safely without throwing in SSR or unsupported browsers.
 *
 * @param {any} win
 */
export function detectWebSpeechSupport(win) {
  if (!win || typeof win !== 'object') {
    return { speechRecognitionSupported: false, speechSynthesisSupported: false };
  }

  const hasRecognition = Boolean(
    typeof win.SpeechRecognition === 'function' ||
      typeof win.webkitSpeechRecognition === 'function'
  );

  const hasSynthesis = Boolean(
    win.speechSynthesis &&
      typeof win.speechSynthesis.speak === 'function' &&
      typeof win.SpeechSynthesisUtterance === 'function'
  );

  return {
    speechRecognitionSupported: hasRecognition,
    speechSynthesisSupported: hasSynthesis,
  };
}

/**
 * Combine finalized and latest interim SpeechRecognition transcripts reliably
 * so early `onend` or manual Stop preserves spoken words even without `isFinal`.
 *
 * @param {string} finalBuffer
 * @param {string} interimBuffer
 * @returns {string}
 */
export function mergeTranscriptBuffers(finalBuffer = '', interimBuffer = '') {
  const finalPart = String(finalBuffer || '').trim();
  const interimPart = String(interimBuffer || '').trim();
  if (finalPart && interimPart) {
    return `${finalPart} ${interimPart}`.replace(/\s{2,}/g, ' ').trim();
  }
  return finalPart || interimPart;
}

/**
 * Map SpeechRecognition / getUserMedia error codes to helpful bilingual UI messages
 * covering iframe sandbox blocks ("Open in New Tab"), missing mics, and no-speech states.
 *
 * @param {string} errorCode
 * @param {'bn' | 'en'} [language='bn']
 * @returns {string}
 */
export function mapSpeechErrorToMessage(errorCode = '', language = 'bn') {
  const code = String(errorCode || '').toLowerCase();
  const isBn = language !== 'en';

  if (
    code === 'not-allowed' ||
    code === 'service-not-allowed' ||
    code === 'notallowederror' ||
    code === 'permissiondeniederror' ||
    code === 'securityerror'
  ) {
    return isBn
      ? 'এমবেডেড প্রিভিউয়ে মাইক্রোফোন ব্লক থাকতে পারে। উপরের ডানদিকের "Open in New Tab / আলাদা ট্যাবে খুলুন" বাটনে ক্লিক করুন অথবা ব্রাউজার সেটিংস থেকে মাইক্রোফোন অনুমতি দিন।'
      : 'Microphone access is blocked in the embedded preview iframe. Please click "Open in New Tab / আলাদা ট্যাবে খুলুন" at the top-right or allow mic permission in browser settings.';
  }

  if (
    code === 'audio-capture' ||
    code === 'notfounderror' ||
    code === 'devicesnotfounderror' ||
    code === 'notreadableerror'
  ) {
    return isBn
      ? 'মাইক্রোফোন পাওয়া যায়নি। ডিভাইসের মাইক্রোফোন সংযোগ পরীক্ষা করুন।'
      : 'No microphone device found. Please check your microphone connection.';
  }

  if (code === 'no-speech') {
    return isBn
      ? 'কোনো কথা শোনা যায়নি, আবার মাইক চেপে বলুন।'
      : 'No speech detected, please tap mic and speak again.';
  }

  if (code === 'unsupported') {
    return isBn
      ? 'এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়। Chrome/Edge ব্যবহার করুন অথবা "Open in New Tab / আলাদা ট্যাবে খুলুন" দিয়ে চেষ্টা করুন।'
      : 'Voice input is not supported in this browser environment. Try Chrome/Edge or click "Open in New Tab / আলাদা ট্যাবে খুলুন".';
  }

  if (code === 'network') {
    return isBn
      ? 'ভয়েস সার্ভারে সংযোগ পেতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      : 'Speech recognition network error. Please check your connection and try again.';
  }

  return isBn
    ? 'ভয়েস চালু করা যায়নি। আবার চেষ্টা করুন অথবা লিখে প্রশ্ন করুন।'
    : 'Unable to start voice recognition. Please try again or type your question.';
}

