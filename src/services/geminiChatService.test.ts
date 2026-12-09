import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEMINI_CHAT_MODELS,
  buildOheeAgroSystemInstruction,
  detectChatLanguage,
  resolveGeminiApiKey,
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

test('resolveGeminiApiKey prioritizes explicit override safely without throwing', () => {
  assert.equal(resolveGeminiApiKey('  test-key-123  '), 'test-key-123');
});

test('sendOheeAgroChatMessage calls primary gemini-3.8-flash via @google/genai directly and caps matchedAnimals at 3', async () => {
  const calls: Array<{ model: string; contents: unknown; config: unknown }> = [];
  const fakeAiFactory = () => ({
    models: {
      generateContent: async (params: { model: string; contents: unknown; config: unknown }) => {
        calls.push(params);
        return {
          text: 'আমাদের #OA-101 সাহিওয়াল গরুটির দাম ৳২,৬৫,০০০।',
        };
      },
    },
  });

  const result = await sendOheeAgroChatMessage({
    message: 'আমার একটি সুস্থ গরু চাই',
    language: 'bn',
    apiKey: 'fake-key-for-unit-test',
    aiClientFactory: fakeAiFactory,
  });

  assert.equal(result.reply, 'আমাদের #OA-101 সাহিওয়াল গরুটির দাম ৳২,৬৫,০০০।');
  assert.equal(result.modelUsed, 'gemini-3.8-flash');
  assert.equal(result.usedFallback, false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, 'gemini-3.8-flash');
  assert.ok(result.matchedAnimals.length >= 1 && result.matchedAnimals.length <= 3);
});

test('sendOheeAgroChatMessage automatically falls back to gemini-3.5-flash-lite if primary model fails', async () => {
  const modelsAttempted: string[] = [];
  const fakeAiFactory = () => ({
    models: {
      generateContent: async (params: { model: string }) => {
        modelsAttempted.push(params.model);
        if (params.model === 'gemini-3.8-flash') {
          throw new Error('429 RESOURCE_EXHAUSTED');
        }
        return {
          text: 'Our #OA-101 Shahi Bull is available at ৳2,65,000.',
        };
      },
    },
  });

  const result = await sendOheeAgroChatMessage({
    message: 'Tell me about #OA-101',
    language: 'en',
    apiKey: 'fake-key-for-unit-test',
    aiClientFactory: fakeAiFactory,
  });

  assert.deepEqual(modelsAttempted, ['gemini-3.8-flash', 'gemini-3.5-flash-lite']);
  assert.equal(result.modelUsed, 'gemini-3.5-flash-lite');
  assert.equal(result.usedFallback, true);
  assert.equal(result.reply, 'Our #OA-101 Shahi Bull is available at ৳2,65,000.');
});

test('sendOheeAgroChatMessage uses helpful local RAG fallback when apiKey is empty in static hosting', async () => {
  const result = await sendOheeAgroChatMessage({
    message: 'Tell me about #OA-L207',
    language: 'en',
    apiKey: '',
  });

  assert.equal(result.modelUsed, 'local-rag-fallback');
  assert.equal(result.usedFallback, true);
  assert.equal(result.missingApiKey, true);
  assert.equal(result.matchedAnimals[0].tagId, '#OA-L207');
  assert.ok(result.reply.includes('#OA-L207'));
  assert.ok(result.reply.includes('+880 1727-507778'));
  assert.ok(!result.reply.includes('HTTP 405'));
  assert.ok(!result.reply.includes('115'));
});

test('sendOheeAgroChatMessage gracefully degrades to local RAG instead of surfacing raw HTTP 405/network errors', async () => {
  const failingAiFactory = () => ({
    models: {
      generateContent: async () => {
        throw new Error('405 Method Not Allowed');
      },
    },
  });

  const result = await sendOheeAgroChatMessage({
    message: 'কোরবানির মাংস হিসাব ও নিয়ম',
    language: 'bn',
    apiKey: 'fake-key-for-unit-test',
    aiClientFactory: failingAiFactory,
  });

  assert.equal(result.modelUsed, 'local-rag-fallback');
  assert.equal(result.error, null);
  assert.ok(!result.reply.includes('405'));
  assert.ok(result.reply.includes('৭ ভাগ'));
  assert.ok(result.reply.includes('+880 1727-507778'));
});
