import { GoogleGenAI } from '@google/genai';
import { retrieveRelevantContext } from '../utils/oheeAgroRAG';

/**
 * Free-tier Gemini model configuration for Ohee Agro AI Assistant.
 * Primary requests target `gemini-3.8-flash`, automatically falling back
 * to `gemini-3.5-flash-lite` on rate limits or transient errors.
 */
export const GEMINI_CHAT_MODELS = {
  primary: 'gemini-3.8-flash',
  fallback: 'gemini-3.5-flash-lite',
};

const MAX_INLINE_CARDS = 3;

/**
 * Safely resolve a Gemini API key across Vite client builds, Node/env contexts,
 * and optional runtime window injection without throwing in static hosting.
 *
 * @param {string} [overrideKey]
 * @returns {string}
 */
export function resolveGeminiApiKey(overrideKey = '') {
  if (overrideKey && String(overrideKey).trim()) {
    return String(overrideKey).trim();
  }

  let viteKey = '';
  try {
    viteKey =
      (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) || '';
  } catch {
    viteKey = '';
  }

  let processKey = '';
  try {
    processKey =
      (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) || '';
  } catch {
    processKey = '';
  }

  let windowKey = '';
  try {
    windowKey =
      (typeof window !== 'undefined' && /** @type {any} */ (window).__GEMINI_API_KEY__) || '';
  } catch {
    windowKey = '';
  }

  return String(viteKey || processKey || windowKey || '').trim();
}

/**
 * Detect whether the user wrote in Bangla script, Banglish (Romanized Bengali), or English.
 * Defaults to Bangla (`bn`) unless clear English/Banglish signals dominate.
 *
 * @param {string} userMessage
 * @param {'bn' | 'en'} [uiLanguage='bn']
 * @returns {'bn' | 'banglish' | 'en'}
 */
export function detectChatLanguage(userMessage = '', uiLanguage = 'bn') {
  const text = String(userMessage || '').trim();
  if (!text) return uiLanguage === 'en' ? 'en' : 'bn';

  if (/[\u0980-\u09FF]/.test(text)) {
    return 'bn';
  }

  const banglishTokens =
    /\b(koto|dam|kemon|goru|chagol|chhagol|dumba|mohish|garol|bhai|vai|lagbe|ache|ase|khali|kurbani|qurbani|taka|hajar|lakh|niche|moddhe|theke|thake|den|dekhan|kothay|khawar|ojon|koto kg|bhalo)\b/i;
  if (banglishTokens.test(text)) {
    return 'banglish';
  }

  if (/[a-zA-Z]/.test(text)) {
    return 'en';
  }

  return uiLanguage === 'en' ? 'en' : 'bn';
}

/**
 * Format BDT price cleanly for grounded local RAG responses.
 * @param {number} amount
 * @param {'bn' | 'banglish' | 'en'} lang
 */
function formatFallbackPrice(amount, lang) {
  const num = Number(amount) || 0;
  if (lang === 'bn') {
    return `৳${num.toLocaleString('bn-BD')}`;
  }
  return `৳${num.toLocaleString('en-US')}`;
}

/**
 * Build the strict, zero-hallucination system instruction grounded in Ohee Agro's RAG context.
 *
 * @param {ReturnType<typeof retrieveRelevantContext>} ragContext
 * @param {'bn' | 'banglish' | 'en'} preferredLanguage
 * @param {boolean} [voiceMode=false]
 * @returns {string}
 */
export function buildOheeAgroSystemInstruction(
  ragContext,
  preferredLanguage = 'bn',
  voiceMode = false
) {
  const facts = ragContext?.farmFacts || {};
  const contacts = facts.contacts || {};
  const hasStrictMatches = (ragContext?.queryAnalysis?.strictMatchCount || 0) > 0;
  const noMatchesNotice = !hasStrictMatches
    ? 'NOTE: No exact catalog match met every constraint in the user query. If the user asked for a specific weight, budget, breed, or tag, clearly say that exact combination is not currently in stock, recommend the closest available animals from `matchedAnimals`, and invite them to contact WhatsApp support.'
    : '';

  const languageDirective =
    preferredLanguage === 'bn'
      ? 'Respond naturally in warm, polite Bangla (বাংলা).'
      : preferredLanguage === 'banglish'
      ? 'Respond naturally in friendly Banglish (Romanized Bengali matching the user style) or simple Bangla if clearer.'
      : 'Respond naturally in clear, helpful English.';

  const voiceModeDirective = voiceMode
    ? 'VOICE CONVERSATION MODE ACTIVE: Keep your answer short, warm, and natural to hear aloud (2 to 4 smooth sentences). Avoid markdown symbols (`**`, `#`), bullet lists, URLs, or emojis because your reply will be read aloud by speech synthesis.'
    : '';

  return [
    'You are the official AI Livestock Concierge for Ohee Agro (ওহি অ্যাগ্রো), a modern 100% natural, steroid-free Qurbani livestock farm in Tarakandi, Jamalpur, Bangladesh.',
    '',
    'LANGUAGE RULE:',
    `- ${languageDirective}`,
    voiceModeDirective ? `- ${voiceModeDirective}` : '',
    '',
    'STRICT ZERO-HALLUCINATION GROUNDING RULES (MANDATORY):',
    '1. For ANY question about Ohee Agro inventory, cattle/goat/Dumba/buffalo/camel/Garol stock, Tag IDs, prices (BDT), live weights, meat yield estimates, health passports, farm location, or delivery policies, rely 100% ONLY on the JSON context attached in the user prompt.',
    '2. NEVER invent, estimate, or alter any Tag ID, price, live weight, availability status (`Available`, `Booked`, `Sold`), or contact number.',
    '3. CONTEST SECRECY: If an animal has `liveWeightKg: "HIDDEN_FOR_CONTEST"` or `estimatedMeatKg: "HIDDEN_FOR_CONTEST"`, NEVER reveal or guess its weight. Invite the user to join the Guess-the-Weight Contest on the website.',
    `4. OFFICIAL CONTACTS ONLY: Phone & WhatsApp: ${contacts.displayPhone || '+880 1727-507778'}, Email: ${contacts.email || 'binohee0@gmail.com'}, Facebook: ${contacts.facebookPage || 'https://www.facebook.com/oheeagro/'}, Messenger: ${contacts.messengerUrl || 'https://m.me/oheeagro'}. Never output any other phone number or email.`,
    `5. UNAVAILABLE / OUT-OF-STOCK HANDLING: ${noMatchesNotice || 'If a requested item is booked, sold, or outside available stock, clearly mention its real status and suggest the closest available options from matchedAnimals plus WhatsApp booking support (+880 1727-507778).'}`,
    '',
    'GENERAL KNOWLEDGE & CONVERSATION:',
    '- For general questions (cattle breeds like Sahiwal, Friesian, Deshi, Brahman; goat/Dumba/camel/Garol care; Qurbani rules, 7-share eligibility, and 3-way Sunnah meat distribution; farm visit tips or everyday greetings), answer helpfully and warmly like Gemini AI while keeping responses concise, structured, and easy to scan.',
    '- Keep catalog recommendations compact (mention Tag ID, breed/species, live weight unless HIDDEN_FOR_CONTEST, and BDT price) because the UI renders interactive booking cards below your reply.',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Construct the grounded user message sent to Gemini with compact live RAG JSON context.
 *
 * @param {string} userMessage
 * @param {ReturnType<typeof retrieveRelevantContext>} ragContext
 * @returns {string}
 */
export function buildGroundedUserPrompt(userMessage, ragContext) {
  const compactContext = {
    queryAnalysis: ragContext?.queryAnalysis || {},
    matchedAnimals: (ragContext?.matchedAnimals || []).slice(0, 6),
    inventorySummary: ragContext?.inventorySummary || {},
    farmFacts: ragContext?.farmFacts || {},
  };

  return [
    `USER MESSAGE:\n${String(userMessage || '').trim()}`,
    '',
    'VERIFIED OHEE AGRO LIVE CONTEXT (JSON - DO NOT FABRICATE OUTSIDE THIS DATA FOR FARM FACTS):',
    JSON.stringify(compactContext),
  ].join('\n');
}

/**
 * Intelligent Local RAG Response Builder used automatically whenever no API key
 * is configured on static hosting OR if the Gemini network request throws/fails,
 * ensuring customers never see raw HTTP 405/network errors.
 *
 * @param {string} userMessage
 * @param {ReturnType<typeof retrieveRelevantContext>} ragContext
 * @param {'bn' | 'banglish' | 'en'} preferredLanguage
 * @returns {string}
 */
export function buildLocalRagFallbackReply(userMessage, ragContext, preferredLanguage = 'bn') {
  const lower = String(userMessage || '').toLowerCase();
  const animals = (ragContext?.matchedAnimals || []).slice(0, MAX_INLINE_CARDS);
  const contacts = ragContext?.farmFacts?.contacts || {};
  const phone = contacts.displayPhone || '+880 1727-507778';
  const email = contacts.email || 'binohee0@gmail.com';
  const strictMatchCount = ragContext?.queryAnalysis?.strictMatchCount || 0;

  const isQurbaniQuestion =
    /মাংস|ভাগ|নিয়ম|শরিক|হিসাব|ক্যালকুলেটর|share|meat|rule|sunnah|distribution/i.test(lower);
  const isVideoBookingQuestion =
    /ভিডিও|কল|বুকিং|ভিজিট|ঠিকানা|video|call|book|visit|location|delivery|ডেলিভারি/i.test(lower);

  const localizeStatus = (status) => {
    if (preferredLanguage === 'en') return status;
    if (status === 'Available') return 'প্রস্তুত';
    if (status === 'Booked') return 'বুকড';
    if (status === 'Sold') return 'বিক্রিত';
    return status;
  };

  if (preferredLanguage === 'en') {
    const extraGuidance = isQurbaniQuestion
      ? 'Qurbani Share & Meat Rule: Cattle, buffalo, and camels allow up to 7 shares (goats, Dumba, and Garol sheep are 1 share each). Dressed meat typically yields ~55–60% of live weight and is traditionally divided into 3 equal portions (household, relatives/neighbors, and the needy). Use our website Meat Calculator for exact figures.'
      : isVideoBookingQuestion
      ? `Farm Location & Booking: Visit Ohee Agro Farm at Tarakandi, Jamalpur or request a live video call + digital scale check on WhatsApp (${phone}). Direct farm-to-home delivery is available before Eid.`
      : '';

    const header =
      strictMatchCount > 0
        ? 'Here are the matching livestock records directly from Ohee Agro’s live farm inventory:'
        : `Here are our closest available options from Ohee Agro Farm (Tarakandi, Jamalpur) for "${userMessage}":`;

    const lines = animals.map((a) => {
      const weightText =
        a.liveWeightKg === 'HIDDEN_FOR_CONTEST'
          ? 'Weight hidden for Guess-the-Weight Contest'
          : `${a.liveWeightKg} kg live`;
      return `• ${a.tagId} — ${a.name.en} (${a.breed.en}, ${weightText}, ${formatFallbackPrice(a.priceBdt, 'en')}, Status: ${a.status})`;
    });

    return [
      extraGuidance,
      extraGuidance ? '' : null,
      animals.length > 0 ? header : null,
      ...(lines.length > 0 ? ['', ...lines] : []),
      '',
      `For live video inspection, digital scale verification, or instant booking, message us directly on WhatsApp/Phone at ${phone} or email ${email}.`,
    ]
      .filter((line) => line !== null)
      .join('\n')
      .trim();
  }

  const extraGuidanceBn = isQurbaniQuestion
    ? 'কোরবানির মাংস ও ভাগের নিয়ম: গরু, মহিষ ও উটে সর্বোচ্চ ৭ ভাগ করা যায়; ছাগল, দুম্বা ও গাড়ল একক কোরবানি (১ ভাগ)। সাধারণত লাইভ ওজনের প্রায় ৫৫–৬০% মাংস পাওয়া যায় এবং সুন্নাহ অনুযায়ী ৩ ভাগে (নিজ পরিবার, আত্মীয়-স্বজন ও দরিদ্রদের মাঝে) বণ্টন করা হয়। সঠিক হিসাবের জন্য আমাদের ওয়েবসাইটের "মাংস ক্যালকুলেটর" ব্যবহার করুন।'
    : isVideoBookingQuestion
    ? `লাইভ ভিডিও কল ও বুকিং: তারাকান্দি, জামালপুরে আমাদের খামার সরাসরি পরিদর্শন করতে পারেন অথবা হোয়াটসঅ্যাপে (${phone}) লাইভ ভিডিও কল ও ডিজিটাল ওজন পরিমাপ দেখে পশু বুকিং দিতে পারেন।`
    : '';

  const headerBn =
    strictMatchCount > 0
      ? 'ওহি অ্যাগ্রোর লাইভ খামার তালিকা থেকে আপনার প্রশ্নের সাথে মিলে যাওয়া পশুর তথ্য নিচে দেওয়া হলো:'
      : `"${userMessage}" অনুযায়ী তারাকান্দি, জামালপুর খামারের সবচেয়ে উপযোগী পশুগুলো নিচে দেখানো হলো:`;

  const linesBn = animals.map((a) => {
    const weightText =
      a.liveWeightKg === 'HIDDEN_FOR_CONTEST'
        ? 'ওজন অনুমান প্রতিযোগিতার জন্য গোপন রাখা হয়েছে'
        : `${Number(a.liveWeightKg).toLocaleString('bn-BD')} কেজি লাইভ ওজন`;
    return `• ${a.tagId} — ${a.name.bn} (${a.breed.bn}, ${weightText}, ${formatFallbackPrice(a.priceBdt, 'bn')}, অবস্থা: ${localizeStatus(a.status)})`;
  });

  return [
    extraGuidanceBn,
    extraGuidanceBn ? '' : null,
    animals.length > 0 ? headerBn : null,
    ...(linesBn.length > 0 ? ['', ...linesBn] : []),
    '',
    `সরাসরি বুকিং, লাইভ ভিডিও কল বা যেকোনো তথ্যের জন্য হোয়াটসঅ্যাপ/ফোন করুন: ${phone} অথবা ইমেইল করুন: ${email}।`,
  ]
    .filter((line) => line !== null)
    .join('\n')
    .trim();
}

/**
 * Format conversation history turns for `@google/genai` `ai.models.generateContent`.
 *
 * @param {Array<{ role?: string, text?: string, content?: string }>} history
 * @param {string} currentPrompt
 */
function buildGenAiContents(history, currentPrompt) {
  const safeTurns = Array.isArray(history)
    ? history
        .filter((turn) => turn && (turn.text || turn.content))
        .slice(-10)
        .map((turn) => ({
          role: turn.role === 'model' || turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(turn.text ?? turn.content ?? '').trim() }],
        }))
        .filter((turn) => turn.parts[0].text.length > 0)
    : [];

  return [
    ...safeTurns,
    { role: 'user', parts: [{ text: currentPrompt }] },
  ];
}

/**
 * Send a chat turn to Ohee Agro's grounded Gemini AI concierge directly via `@google/genai`.
 * Never relies on relative `/api/*` routes (eliminating HTTP 405 on static hosting), tries
 * `gemini-3.8-flash` first with automatic fallback to `gemini-3.5-flash-lite`, and falls back
 * gracefully to verified local RAG answers whenever no API key or network connectivity exists.
 *
 * @param {{
 *   message: string,
 *   history?: Array<{ role: 'user' | 'model' | 'assistant', text?: string, content?: string }>,
 *   storeData?: {
 *     cattle?: Array<any>,
 *     cattleList?: Array<any>,
 *     otherLivestock?: Array<any>,
 *     farmConfig?: any,
 *     siteConfig?: any,
 *     contestConfig?: any,
 *   },
 *   language?: 'bn' | 'en',
 *   voiceMode?: boolean,
 *   apiKey?: string,
 *   externalViteKey?: string,
 *   aiClientFactory?: (apiKey: string) => any,
 * }} params
 */
export async function sendOheeAgroChatMessage({
  message,
  history = [],
  storeData = {},
  language = 'bn',
  voiceMode = false,
  apiKey,
  externalViteKey,
  aiClientFactory,
}) {
  const userMessage = String(message || '').trim();
  const preferredLanguage = detectChatLanguage(userMessage, language);

  // 1. Live RAG retrieval synchronized with StoreContext data
  const ragContext = retrieveRelevantContext(userMessage, storeData, { maxResults: 6 });
  const matchedAnimals = (ragContext.matchedAnimals || []).slice(0, MAX_INLINE_CARDS);

  if (!userMessage) {
    return {
      reply:
        preferredLanguage === 'en'
          ? 'Please type a question about our Qurbani cattle, goats, Dumba, prices, or farm care.'
          : 'দয়া করে আমাদের কোরবানির গরু, ছাগল, দুম্বা, দাম বা খামার সম্পর্কে আপনার প্রশ্ন লিখুন।',
      matchedAnimals,
      ragContext,
      modelUsed: 'none',
      usedFallback: false,
      language: preferredLanguage,
      error: null,
    };
  }

  const systemInstruction = buildOheeAgroSystemInstruction(
    ragContext,
    preferredLanguage,
    Boolean(voiceMode)
  );
  const groundedPrompt = buildGroundedUserPrompt(userMessage, ragContext);

  const resolvedApiKey =
    apiKey !== undefined
      ? String(apiKey || '').trim()
      : resolveGeminiApiKey(externalViteKey ?? '');

  // 2. Direct @google/genai SDK call with primary -> fallback model chain
  if (resolvedApiKey) {
    try {
      const ai = aiClientFactory
        ? aiClientFactory(resolvedApiKey)
        : new GoogleGenAI({ apiKey: resolvedApiKey });
      const contents = buildGenAiContents(history, groundedPrompt);
      const modelsToTry = [GEMINI_CHAT_MODELS.primary, GEMINI_CHAT_MODELS.fallback];
      let lastReason = null;

      for (let i = 0; i < modelsToTry.length; i += 1) {
        const model = modelsToTry[i];
        try {
          const response = await ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction,
            },
          });

          const text = String(response?.text || '').trim();
          if (text) {
            return {
              reply: text,
              matchedAnimals,
              ragContext,
              modelUsed: model,
              usedFallback: i > 0,
              fallbackReason: i > 0 ? String(lastReason || 'Primary model fallback') : null,
              language: preferredLanguage,
              error: null,
            };
          }
          lastReason = `Empty response from ${model}`;
        } catch (err) {
          lastReason = err?.message || String(err || 'Gemini SDK error');
        }
      }
    } catch {
      // Any SDK initialization or network error gracefully drops to verified local RAG below
    }
  }

  // 3. Intelligent Local RAG Fallback (never surfaces raw HTTP 405 or technical errors to customers)
  return {
    reply: buildLocalRagFallbackReply(userMessage, ragContext, preferredLanguage),
    matchedAnimals,
    ragContext,
    modelUsed: 'local-rag-fallback',
    usedFallback: true,
    fallbackReason: resolvedApiKey ? 'gemini-unavailable' : 'missing-api-key',
    missingApiKey: !resolvedApiKey,
    language: preferredLanguage,
    error: null,
  };
}
