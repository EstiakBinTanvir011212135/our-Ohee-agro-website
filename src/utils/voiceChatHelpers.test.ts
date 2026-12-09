import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectWebSpeechSupport,
  mapSpeechErrorToMessage,
  mergeTranscriptBuffers,
  pickPreferredSpeechVoice,
  resolveSpeechLanguageTag,
  splitSpeechIntoChunks,
  stripTextForSpeech,
} from './voiceChatHelpers';

test('stripTextForSpeech removes markdown, emojis, URLs, and formats tags/currency cleanly', () => {
  const dirty =
    '✨ **ওহি অ্যাগ্রো** #OA-101 দাম ৳২,৬৫,০০০।\n- আরও দেখুন [এখানে](https://wa.me/8801727507778) https://oheeagro.com';
  const cleaned = stripTextForSpeech(dirty, 'bn');

  assert.ok(!cleaned.includes('**'));
  assert.ok(!cleaned.includes('#'));
  assert.ok(!cleaned.includes('https://'));
  assert.ok(!cleaned.includes('✨'));
  assert.ok(cleaned.includes('ওহি অ্যাগ্রো'));
  assert.ok(cleaned.includes('OA 101'));
  assert.ok(cleaned.includes('২,৬৫,০০০ টাকা'));
});

test('resolveSpeechLanguageTag prefers bn-BD for Bangla and en-US for English text', () => {
  assert.equal(resolveSpeechLanguageTag('bn', 'গরু কত কেজি?'), 'bn-BD');
  assert.equal(resolveSpeechLanguageTag('en', 'আমার গরু চাই'), 'bn-BD');
  assert.equal(resolveSpeechLanguageTag('bn', 'Show me available Dumba cattle'), 'en-US');
  assert.equal(resolveSpeechLanguageTag('en', ''), 'en-US');
});

test('pickPreferredSpeechVoice finds exact or language-prefix voice cleanly', () => {
  const voices = [
    { lang: 'en-GB', name: 'English UK' },
    { lang: 'bn-IN', name: 'Bangla IN' },
    { lang: 'bn-BD', name: 'Bangla BD' },
  ];

  assert.equal(pickPreferredSpeechVoice(voices, 'bn-BD')?.name, 'Bangla BD');
  assert.equal(pickPreferredSpeechVoice([{ lang: 'bn-IN', name: 'Bangla IN' }], 'bn-BD')?.name, 'Bangla IN');
  assert.equal(pickPreferredSpeechVoice(voices, 'en-US')?.name, 'English UK');
  assert.equal(pickPreferredSpeechVoice([], 'bn-BD'), null);
});

test('splitSpeechIntoChunks splits long replies on sentence boundaries under max length', () => {
  const longText =
    'প্রথম বাক্য এখানে শেষ হলো। দ্বিতীয় বাক্যটি একটু লম্বা হলেও আমরা সুন্দরভাবে ভাগ করে দিচ্ছি। তৃতীয় বাক্যটিও একই সাথে যোগ করা হলো যাতে সব অংশ ঠিকমতো পড়া হয়।';
  const chunks = splitSpeechIntoChunks(longText, 90);

  assert.ok(chunks.length >= 2);
  assert.ok(chunks.every((chunk) => chunk.length <= 90));
});

test('detectWebSpeechSupport safely handles unsupported browsers and SSR without throwing', () => {
  assert.deepEqual(detectWebSpeechSupport(null), {
    speechRecognitionSupported: false,
    speechSynthesisSupported: false,
  });

  assert.deepEqual(
    detectWebSpeechSupport({
      webkitSpeechRecognition: function FakeRec() {},
      speechSynthesis: { speak: () => {} },
      SpeechSynthesisUtterance: function FakeUtt() {},
    }),
    {
      speechRecognitionSupported: true,
      speechSynthesisSupported: true,
    }
  );
});

test('mergeTranscriptBuffers retains interim words when final buffer is empty or partial', () => {
  assert.equal(mergeTranscriptBuffers('', 'দুম্বা দেখাও'), 'দুম্বা দেখাও');
  assert.equal(mergeTranscriptBuffers('লাল গরু', 'কত দাম'), 'লাল গরু কত দাম');
  assert.equal(mergeTranscriptBuffers('  ', '  '), '');
});

test('mapSpeechErrorToMessage returns helpful bilingual messages including iframe new-tab guidance', () => {
  const bnBlocked = mapSpeechErrorToMessage('not-allowed', 'bn');
  const enBlocked = mapSpeechErrorToMessage('service-not-allowed', 'en');
  assert.ok(bnBlocked.includes('Open in New Tab / আলাদা ট্যাবে খুলুন'));
  assert.ok(enBlocked.includes('Open in New Tab / আলাদা ট্যাবে খুলুন'));

  assert.ok(mapSpeechErrorToMessage('no-speech', 'bn').includes('কোনো কথা শোনা যায়নি'));
  assert.ok(mapSpeechErrorToMessage('no-speech', 'en').includes('No speech detected'));
  assert.ok(mapSpeechErrorToMessage('audio-capture', 'bn').includes('মাইক্রোফোন পাওয়া যায়নি'));
  assert.ok(mapSpeechErrorToMessage('audio-capture', 'en').includes('No microphone device found'));
});

