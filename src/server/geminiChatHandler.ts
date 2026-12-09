import { GoogleGenAI } from '@google/genai';

export const PRIMARY_MODEL = 'gemini-3.8-flash';
export const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

export interface ChatHistoryTurn {
  role: 'user' | 'model' | 'assistant';
  text?: string;
  content?: string;
}

export interface GeminiChatRequest {
  apiKey?: string;
  systemInstruction: string;
  prompt: string;
  history?: ChatHistoryTurn[];
  primaryModel?: string;
  fallbackModel?: string;
  client?: {
    models: {
      generateContent: (params: Record<string, unknown>) => Promise<{ text?: string }>;
    };
  };
}

export interface GeminiChatSuccessResult {
  ok: true;
  reply: string;
  modelUsed: string;
  usedFallback: boolean;
  fallbackReason: string | null;
}

export interface GeminiChatErrorResult {
  ok: false;
  status: number;
  errorCode: 'MISSING_API_KEY' | 'AUTH_ERROR' | 'BAD_REQUEST' | 'UPSTREAM_ERROR';
  missingApiKey?: boolean;
  message: string;
}

export type GeminiChatResult = GeminiChatSuccessResult | GeminiChatErrorResult;

/**
 * Create a server-side GoogleGenAI client with required AI Studio telemetry headers.
 */
export function createGeminiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const candidate = err as { status?: number; code?: number; statusCode?: number };
  return candidate.status ?? candidate.statusCode ?? (typeof candidate.code === 'number' ? candidate.code : undefined);
}

function getErrorText(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message?: unknown }).message || '');
  }
  return String(err || '');
}

/**
 * Determine if an error from the primary model represents a rate limit or temporary outage
 * that warrants automatic retry on the fallback model.
 */
export function isRetryableGeminiError(err: unknown): boolean {
  const status = getErrorStatus(err);
  const message = getErrorText(err).toLowerCase();

  if (status === 429 || status === 408 || (status !== undefined && status >= 500)) {
    return true;
  }

  return /(429|resource_exhausted|rate limit|quota|temporar|unavailable|overloaded|timeout|timed out|econnreset|etimedout|503|502|504|500|fetch failed)/i.test(
    message
  );
}

/**
 * Determine if an error represents an invalid key or permission error that must be surfaced.
 */
export function isAuthGeminiError(err: unknown): boolean {
  const status = getErrorStatus(err);
  const message = getErrorText(err).toLowerCase();

  if (status === 401 || status === 403) {
    return true;
  }
  if (status === 400 && /(api[_\s]?key|invalid key|api key not valid)/i.test(message)) {
    return true;
  }
  return /(permission_denied|api_key_invalid|api key not valid|unauthenticated)/i.test(message);
}

/**
 * Normalize prior conversation turns and append the current grounded user prompt.
 */
export function buildGeminiContents(history: ChatHistoryTurn[] = [], prompt: string) {
  const safeTurns = Array.isArray(history)
    ? history
        .filter((turn) => turn && (turn.text || turn.content))
        .slice(-10)
        .map((turn) => ({
          role: turn.role === 'model' || turn.role === 'assistant' ? ('model' as const) : ('user' as const),
          parts: [{ text: String(turn.text ?? turn.content ?? '').trim() }],
        }))
        .filter((turn) => turn.parts[0].text.length > 0)
    : [];

  return [
    ...safeTurns,
    {
      role: 'user' as const,
      parts: [{ text: String(prompt || '').trim() }],
    },
  ];
}

/**
 * Execute a grounded Gemini chat generation with primary -> fallback automatic retry.
 */
export async function executeGeminiChatWithFallback(request: GeminiChatRequest): Promise<GeminiChatResult> {
  const apiKey = String(request.apiKey ?? '').trim();
  if ((!apiKey || apiKey === 'MY_GEMINI_API_KEY') && !request.client) {
    return {
      ok: false,
      status: 503,
      errorCode: 'MISSING_API_KEY',
      missingApiKey: true,
      message: 'GEMINI_API_KEY is not configured in this environment.',
    };
  }

  const prompt = String(request.prompt || '').trim();
  if (!prompt) {
    return {
      ok: false,
      status: 400,
      errorCode: 'BAD_REQUEST',
      message: 'Prompt is required.',
    };
  }

  const primaryModel = request.primaryModel || PRIMARY_MODEL;
  const fallbackModel = request.fallbackModel || FALLBACK_MODEL;
  const ai = request.client ?? createGeminiClient(apiKey);
  const contents = buildGeminiContents(request.history, prompt);

  try {
    const primaryResponse = await ai.models.generateContent({
      model: primaryModel,
      contents,
      config: {
        systemInstruction: request.systemInstruction,
      },
    });

    const reply = (primaryResponse.text ?? '').trim();
    if (!reply) {
      throw new Error('Empty response text received from primary model.');
    }

    return {
      ok: true,
      reply,
      modelUsed: primaryModel,
      usedFallback: false,
      fallbackReason: null,
    };
  } catch (primaryErr) {
    if (isAuthGeminiError(primaryErr)) {
      const status = getErrorStatus(primaryErr) || 403;
      return {
        ok: false,
        status,
        errorCode: 'AUTH_ERROR',
        message: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
      };
    }

    if (!isRetryableGeminiError(primaryErr) && !/empty response/i.test(getErrorText(primaryErr))) {
      return {
        ok: false,
        status: getErrorStatus(primaryErr) || 500,
        errorCode: 'UPSTREAM_ERROR',
        message: getErrorText(primaryErr) || 'Failed to generate response from Gemini.',
      };
    }

    try {
      const fallbackResponse = await ai.models.generateContent({
        model: fallbackModel,
        contents,
        config: {
          systemInstruction: request.systemInstruction,
        },
      });

      const reply = (fallbackResponse.text ?? '').trim();
      if (!reply) {
        return {
          ok: false,
          status: 502,
          errorCode: 'UPSTREAM_ERROR',
          message: 'Fallback Gemini model returned an empty response.',
        };
      }

      return {
        ok: true,
        reply,
        modelUsed: fallbackModel,
        usedFallback: true,
        fallbackReason: getErrorText(primaryErr) || 'Primary model temporary failure or rate limit',
      };
    } catch (fallbackErr) {
      if (isAuthGeminiError(fallbackErr)) {
        return {
          ok: false,
          status: getErrorStatus(fallbackErr) || 403,
          errorCode: 'AUTH_ERROR',
          message: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
        };
      }

      return {
        ok: false,
        status: getErrorStatus(fallbackErr) || 502,
        errorCode: 'UPSTREAM_ERROR',
        message: getErrorText(fallbackErr) || 'Both primary and fallback Gemini models failed.',
      };
    }
  }
}
