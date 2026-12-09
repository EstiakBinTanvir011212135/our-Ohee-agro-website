import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FALLBACK_MODEL,
  PRIMARY_MODEL,
  executeGeminiChatWithFallback,
  isAuthGeminiError,
  isRetryableGeminiError,
} from './geminiChatHandler';

test('executeGeminiChatWithFallback calls gemini-3.8-flash first on success', async () => {
  const seenModels: string[] = [];
  const fakeClient = {
    models: {
      generateContent: async (params: Record<string, unknown>) => {
        seenModels.push(String(params.model));
        return { text: 'ওহি অ্যাগ্রোতে আপনাকে স্বাগতম!' };
      },
    },
  };

  const result = await executeGeminiChatWithFallback({
    apiKey: 'test-key',
    systemInstruction: 'Strict ground',
    prompt: 'গরু আছে?',
    client: fakeClient,
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.modelUsed, PRIMARY_MODEL);
    assert.equal(result.usedFallback, false);
    assert.equal(result.reply, 'ওহি অ্যাগ্রোতে আপনাকে স্বাগতম!');
  }
  assert.deepEqual(seenModels, ['gemini-3.8-flash']);
});

test('executeGeminiChatWithFallback retries automatically with gemini-3.5-flash-lite on 429 rate limit', async () => {
  const seenModels: string[] = [];
  const fakeClient = {
    models: {
      generateContent: async (params: Record<string, unknown>) => {
        seenModels.push(String(params.model));
        if (params.model === PRIMARY_MODEL) {
          const err = new Error('429 RESOURCE_EXHAUSTED rate limit exceeded') as Error & { status?: number };
          err.status = 429;
          throw err;
        }
        return { text: 'Fallback reply grounded in Ohee Agro.' };
      },
    },
  };

  const result = await executeGeminiChatWithFallback({
    apiKey: 'test-key',
    systemInstruction: 'Strict ground',
    prompt: 'Tell me about OA-101',
    client: fakeClient,
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.modelUsed, FALLBACK_MODEL);
    assert.equal(result.usedFallback, true);
    assert.equal(result.reply, 'Fallback reply grounded in Ohee Agro.');
  }
  assert.deepEqual(seenModels, ['gemini-3.8-flash', 'gemini-3.5-flash-lite']);
});

test('executeGeminiChatWithFallback does not mask auth errors and signals missing key cleanly', async () => {
  const missingResult = await executeGeminiChatWithFallback({
    apiKey: '',
    systemInstruction: 'Strict ground',
    prompt: 'Hello',
  });
  assert.equal(missingResult.ok, false);
  if (!missingResult.ok) {
    assert.equal(missingResult.status, 503);
    assert.equal(missingResult.missingApiKey, true);
  }

  const fakeAuthErrorClient = {
    models: {
      generateContent: async () => {
        const err = new Error('API_KEY_INVALID') as Error & { status?: number };
        err.status = 400;
        throw err;
      },
    },
  };
  const authResult = await executeGeminiChatWithFallback({
    apiKey: 'bad-key',
    systemInstruction: 'Strict ground',
    prompt: 'Hello',
    client: fakeAuthErrorClient,
  });
  assert.equal(authResult.ok, false);
  if (!authResult.ok) {
    assert.equal(authResult.errorCode, 'AUTH_ERROR');
  }

  assert.equal(isRetryableGeminiError({ status: 429 }), true);
  assert.equal(isAuthGeminiError({ status: 403, message: 'PERMISSION_DENIED' }), true);
});
