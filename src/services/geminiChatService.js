import { retrieveRelevantContext } from '../utils/oheeAgroRAG';

/**
 * Free-tier Gemini model configuration for Ohee Agro AI Assistant.
 * Primary requests target `gemini-3.8-flash`, automatically falling back
 * to `gemini-3.5-flash-lite` on rate limits or transient server errors.
 */
export const GEMINI_CHAT_MODELS = {
  primary: 'gemini-3.8-flash',
  fallback: 'gemini-3.5-flash-lite',
};

const DEFAULT_CHAT_ENDPOINT = '/api/gemini/chat';
const MAX_INLINE_CARDS = 3;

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
 * Format BDT price cleanly for grounded local fallback responses.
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
 * Graceful local RAG response builder used ONLY when GEMINI_API_KEY is missing in an
 * external/static environment. Never fabricates prices, weights, or contacts.
 *
 * @param {string} userMessage
 * @param {ReturnType<typeof retrieveRelevantContext>} ragContext
 * @param {'bn' | 'banglish' | 'en'} preferredLanguage
 * @returns {string}
 */
export function buildLocalRagFallbackReply(userMessage, ragContext, preferredLanguage = 'bn') {
  const animals = (ragContext?.matchedAnimals || []).slice(0, MAX_INLINE_CARDS);
  const contacts = ragContext?.farmFacts?.contacts || {};
  const phone = contacts.displayPhone || '+880 1727-507778';
  const email = contacts.email || 'binohee0@gmail.com';
  const strictMatchCount = ragContext?.queryAnalysis?.strictMatchCount || 0;

  if (preferredLanguage === 'en') {
    const header =
      strictMatchCount > 0
        ? 'Here are the matching livestock records directly from Ohee Agro’s live farm inventory:'
        : `We could not find an exact match for every filter in "${userMessage}", so here are our closest available options from Tarakandi, Jamalpur:`;

    const lines = animals.map((a) => {
      const weightText =
        a.liveWeightKg === 'HIDDEN_FOR_CONTEST'
          ? 'Weight hidden for Guess-the-Weight Contest'
          : `${a.liveWeightKg} kg live`;
      return `• ${a.tagId} — ${a.name.en} (${a.breed.en}, ${weightText}, ${formatFallbackPrice(a.priceBdt, 'en')}, Status: ${a.status})`;
    });

    return [
      header,
      '',
      ...lines,
      '',
      `For live video inspection, digital scale verification, or instant booking, contact Ohee Agro on WhatsApp/Phone at ${phone} or email ${email}.`,
    ].join('\n');
  }

  const header =
    strictMatchCount > 0
      ? 'ওহি অ্যাগ্রোর লাইভ খামার তালিকা থেকে আপনার প্রশ্নের সাথে মিলে যাওয়া পশুর তথ্য নিচে দেওয়া হলো:'
      : `"${userMessage}" অনুযায়ী হুবহু মিল পাওয়া যায়নি, তবে তারাকান্দি, জামালপুর খামারের সবচেয়ে কাছাকাছি পশুগুলো নিচে দেখানো হলো:`;

  const lines = animals.map((a) => {
    const weightText =
      a.liveWeightKg === 'HIDDEN_FOR_CONTEST'
        ? 'ওজন অনুমান প্রতিযোগিতার জন্য গোপন রাখা হয়েছে'
        : `${a.liveWeightKg} কেজি লাইভ ওজন`;
    return `• ${a.tagId} — ${a.name.bn} (${a.breed.bn}, ${weightText}, ${formatFallbackPrice(a.priceBdt, 'bn')}, অবস্থা: ${a.status})`;
  });

  return [
    header,
    '',
    ...lines,
    '',
    `লাইভ ভিডিও কল বা বুকিংয়ের জন্য সরাসরি হোয়াটসঅ্যাপ/ফোন করুন: ${phone} অথবা ইমেইল করুন: ${email}।`,
  ].join('\n');
}

/**
 * Safely read optional `import.meta.env.VITE_GEMINI_API_KEY` when the app is exported
 * outside Google AI Studio as a standalone Vite bundle.
 * Never embeds or exposes server secrets in Google AI Studio mode.
 *
 * @returns {string}
 */
function readOptionalExternalViteKey() {
  try {
    return String(import.meta?.env?.VITE_GEMINI_API_KEY || '').trim();
  } catch {
    return '';
  }
}

/**
 * Fallback direct Gemini REST call ONLY when exported externally with an explicit
 * `VITE_GEMINI_API_KEY` and no `/api/gemini/chat` backend route available.
 */
async function callExternalViteGeminiRest({
  apiKey,
  systemInstruction,
  prompt,
  history,
  fetchFn,
}) {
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

  const contents = [
    ...safeTurns,
    { role: 'user', parts: [{ text: prompt }] },
  ];

  const modelsToTry = [GEMINI_CHAT_MODELS.primary, GEMINI_CHAT_MODELS.fallback];
  let lastError = null;

  for (let i = 0; i < modelsToTry.length; i += 1) {
    const model = modelsToTry[i];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || '')
        .join('')
        .trim();
      if (text) {
        return {
          ok: true,
          reply: text,
          modelUsed: model,
          usedFallback: i > 0,
          fallbackReason: i > 0 ? String(lastError || 'Rate limit or temporary failure') : null,
        };
      }
    }

    const errText = await res.text().catch(() => '');
    lastError = `HTTP ${res.status}: ${errText}`;
    const isRetryable = res.status === 429 || res.status >= 500 || res.status === 408;
    if (!isRetryable) {
      return {
        ok: false,
        status: res.status,
        errorCode: res.status === 400 || res.status === 403 ? 'AUTH_ERROR' : 'UPSTREAM_ERROR',
        message: 'Gemini API request failed. Please verify your API key.',
      };
    }
  }

  return {
    ok: false,
    status: 502,
    errorCode: 'UPSTREAM_ERROR',
    message: String(lastError || 'Gemini models failed'),
  };
}

/**
 * Send a chat turn to Ohee Agro's grounded Gemini AI concierge.
 *
 * 1. Retrieves live grounded context via `retrieveRelevantContext(message, storeData)`.
 * 2. Sends the grounded prompt + conversation history to `/api/gemini/chat`
 *    (which uses server-side `@google/genai` with `process.env.GEMINI_API_KEY` automatically in AI Studio,
 *    trying `gemini-3.8-flash` first and auto-falling back to `gemini-3.5-flash-lite`).
 * 3. Returns `{ reply, matchedAnimals, ragContext, modelUsed, usedFallback, language, error }`
 *    where `matchedAnimals` holds up to 3 relevant livestock items for interactive UI booking cards.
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
 *   endpoint?: string,
 *   fetchImpl?: typeof fetch,
 *   externalViteKey?: string,
 * }} params
 */
export async function sendOheeAgroChatMessage({
  message,
  history = [],
  storeData = {},
  language = 'bn',
  voiceMode = false,
  endpoint = DEFAULT_CHAT_ENDPOINT,
  fetchImpl,
  externalViteKey,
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
  const fetchFn = fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);

  // 2. Call Google AI Studio server-side Gemini proxy route (/api/gemini/chat)
  if (fetchFn) {
    try {
      const response = await fetchFn(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: groundedPrompt,
          systemInstruction,
          history,
          primaryModel: GEMINI_CHAT_MODELS.primary,
          fallbackModel: GEMINI_CHAT_MODELS.fallback,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.ok && payload?.reply) {
        return {
          reply: payload.reply,
          matchedAnimals,
          ragContext,
          modelUsed: payload.modelUsed || GEMINI_CHAT_MODELS.primary,
          usedFallback: Boolean(payload.usedFallback),
          fallbackReason: payload.fallbackReason || null,
          language: preferredLanguage,
          error: null,
        };
      }

      // If key is missing in external env, check optional external VITE_GEMINI_API_KEY before local RAG fallback
      const isMissingKey = Boolean(payload?.missingApiKey) || response.status === 404;
      if (!isMissingKey) {
        return {
          reply:
            preferredLanguage === 'en'
              ? `Unable to reach the AI assistant right now (${payload?.message || `HTTP ${response.status}`}). For instant help, message us on WhatsApp at +880 1727-507778.`
              : `এই মুহূর্তে এআই অ্যাসিস্ট্যান্ট থেকে উত্তর পাওয়া যায়নি (${payload?.message || `HTTP ${response.status}`})। দ্রুত সহায়তার জন্য হোয়াটসঅ্যাপ করুন: +৮৮০ ১৭২৭-৫০৭৭৭৮।`,
          matchedAnimals,
          ragContext,
          modelUsed: 'error',
          usedFallback: false,
          language: preferredLanguage,
          error: payload?.message || `HTTP ${response.status}`,
        };
      }
    } catch {
      // Static export / network without local API proxy -> proceed to optional external VITE key or RAG fallback
    }
  }

  // 3. Optional external Vite export key support (if explicitly provided outside AI Studio)
  const viteApiKey = String(externalViteKey ?? readOptionalExternalViteKey()).trim();
  if (viteApiKey && fetchFn) {
    const extResult = await callExternalViteGeminiRest({
      apiKey: viteApiKey,
      systemInstruction,
      prompt: groundedPrompt,
      history,
      fetchFn,
    });

    if (extResult.ok) {
      return {
        reply: extResult.reply,
        matchedAnimals,
        ragContext,
        modelUsed: extResult.modelUsed,
        usedFallback: extResult.usedFallback,
        fallbackReason: extResult.fallbackReason,
        language: preferredLanguage,
        error: null,
      };
    }

    return {
      reply:
        preferredLanguage === 'en'
          ? `Unable to verify the Gemini API key (${extResult.message}). Contact Ohee Agro directly at +880 1727-507778.`
          : `জেমিনি এপিআই কী যাচাই করা যায়নি (${extResult.message})। সরাসরি যোগাযোগ করুন: +৮৮০ ১৭২৭-৫০৭৭৭৮।`,
      matchedAnimals,
      ragContext,
      modelUsed: 'error',
      usedFallback: false,
      language: preferredLanguage,
      error: extResult.message,
    };
  }

  // 4. Graceful local RAG fallback ONLY when no API key is configured in an external environment
  return {
    reply: buildLocalRagFallbackReply(userMessage, ragContext, preferredLanguage),
    matchedAnimals,
    ragContext,
    modelUsed: 'local-rag-fallback',
    usedFallback: true,
    fallbackReason: 'missing-api-key',
    missingApiKey: true,
    language: preferredLanguage,
    error: null,
  };
}
