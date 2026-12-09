import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEMINI_CHAT_MODELS,
  buildOheeAgroSystemInstruction,
  detectChatLanguage,
  sendOheeAgroChatMessage,
} from './geminiChatService';
import { retrieveRelevantContext } from '../utils/oheeAgroRAG';

test('GEMINI_CHAT_MODELS matches required free-tier model aliases', () => {
  assert.equal(GEMINI_CHAT_MODELS.primary, 'gemini-3.8-flash');
  assert.equal(GEMINI_CHAT_MODELS.fallback, 'gemini-3.5-flash-lite');
});

test('detectChatLanguage identifies Bangla, Banglish, and English accurately', () => {
  assert.equal(detectChatLanguage('৩০০ কেজির মধ্যে লাল গরু আছে?', 'bn'), 'bn');
  assert.equal(detectChatLanguage('300 kg er moddhe lal goru ase vai?', 'bn'), 'banglish');
  assert.equal(detectChatLanguage('Do you have any Sahiwal cattle available?', 'bn'), 'en');
  assert.equal(detectChatLanguage('', 'bn'), 'bn');
});

test('buildOheeAgroSystemInstruction enforces contacts, grounding, and contest secrecy', () => {
  const rag = retrieveRelevantContext('#OA-L207');
  const instruction = buildOheeAgroSystemInstruction(rag, 'bn');

  assert.ok(instruction.includes('+880 1727-507778'));
  assert.ok(instruction.includes('binohee0@gmail.com'));
  assert.ok(instruction.includes('HIDDEN_FOR_CONTEST'));
  assert.ok(!instruction.includes('VOICE CONVERSATION MODE ACTIVE'));

  const voiceInstruction = buildOheeAgroSystemInstruction(rag, 'en', true);
  assert.ok(voiceInstruction.includes('VOICE CONVERSATION MODE ACTIVE'));
});

test('sendOheeAgroChatMessage sends grounded context to /api/gemini/chat and caps matchedAnimals at 3', async () => {
  let capturedBody: Record<string, unknown> = {};
  const mockFetch = async (_url: string, init?: RequestInit) => {
    capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
    return new Response(
      JSON.stringify({
        ok: true,
        reply: 'আমাদের #OA-101 সাহিওয়াল গরুটির দাম ৳২,৬৫,০০০।',
        modelUsed: 'gemini-3.8-flash',
        usedFallback: false,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const result = await sendOheeAgroChatMessage({
    message: 'আমার একটি সুস্থ গরু চাই',
    language: 'bn',
    fetchImpl: mockFetch as typeof fetch,
  });

  assert.equal(result.reply, 'আমাদের #OA-101 সাহিওয়াল গরুটির দাম ৳২,৬৫,০০০।');
  assert.equal(result.modelUsed, 'gemini-3.8-flash');
  assert.equal(result.usedFallback, false);
  assert.ok(result.matchedAnimals.length >= 1 && result.matchedAnimals.length <= 3);
  assert.equal(capturedBody.primaryModel, 'gemini-3.8-flash');
  assert.equal(capturedBody.fallbackModel, 'gemini-3.5-flash-lite');
});

test('sendOheeAgroChatMessage uses graceful local RAG fallback only when API key is missing externally', async () => {
  const missingKeyFetch = async () =>
    new Response(
      JSON.stringify({
        ok: false,
        errorCode: 'MISSING_API_KEY',
        missingApiKey: true,
        message: 'GEMINI_API_KEY missing',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );

  const result = await sendOheeAgroChatMessage({
    message: 'Tell me about #OA-L207',
    language: 'en',
    fetchImpl: missingKeyFetch as typeof fetch,
    externalViteKey: '',
  });

  assert.equal(result.modelUsed, 'local-rag-fallback');
  assert.equal(result.usedFallback, true);
  assert.equal(result.matchedAnimals[0].tagId, '#OA-L207');
  assert.ok(result.reply.includes('#OA-L207'));
  assert.ok(result.reply.includes('+880 1727-507778'));
  assert.ok(!result.reply.includes('115'));
});

test('sendOheeAgroChatMessage surfaces auth errors clearly instead of masking with fake model reply', async () => {
  const authFailFetch = async () =>
    new Response(
      JSON.stringify({
        ok: false,
        errorCode: 'AUTH_ERROR',
        message: 'Invalid API key',
      }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );

  const result = await sendOheeAgroChatMessage({
    message: 'Hello',
    language: 'en',
    fetchImpl: authFailFetch as typeof fetch,
  });

  assert.equal(result.modelUsed, 'error');
  assert.equal(result.error, 'Invalid API key');
  assert.ok(result.reply.includes('+880 1727-507778'));
});
