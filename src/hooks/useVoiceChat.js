import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  detectWebSpeechSupport,
  mapSpeechErrorToMessage,
  mergeTranscriptBuffers,
  pickPreferredSpeechVoice,
  resolveSpeechLanguageTag,
  splitSpeechIntoChunks,
  stripTextForSpeech,
} from '../utils/voiceChatHelpers';

/**
 * Two-way free browser Voice Search (SpeechRecognition) & Speech Reply (SpeechSynthesis) hook
 * with explicit `getUserMedia` mic priming, `bn-BD` -> `en-US` fallback, ref-backed interim+final
 * transcript preservation, iframe sandbox error guidance, and hands-free Live Talk loop.
 *
 * @param {{
 *   language?: 'bn' | 'en',
 *   onTranscriptReady?: (transcript: string) => void,
 * }} options
 */
export function useVoiceChat({ language = 'bn', onTranscriptReady } = {}) {
  const capabilities = useMemo(
    () => detectWebSpeechSupport(typeof window !== 'undefined' ? window : null),
    []
  );

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const [liveTalkActive, setLiveTalkActive] = useState(false);
  const [voiceError, setVoiceError] = useState(null);

  const recognitionRef = useRef(null);
  const isMountedRef = useRef(true);
  const speechSessionRef = useRef(0);
  const listeningSessionRef = useRef(0);
  const liveTalkRef = useRef(false);
  const resumeTimerRef = useRef(null);
  const finishFallbackTimerRef = useRef(null);
  const onTranscriptReadyRef = useRef(onTranscriptReady);
  const languageRef = useRef(language);
  const transcriptBufferRef = useRef({ final: '', interim: '', submitted: false });

  useEffect(() => {
    onTranscriptReadyRef.current = onTranscriptReady;
  }, [onTranscriptReady]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    liveTalkRef.current = liveTalkActive;
  }, [liveTalkActive]);

  // Warm up browser voices list cleanly
  useEffect(() => {
    if (!capabilities.speechSynthesisSupported || typeof window === 'undefined') return undefined;
    const synth = window.speechSynthesis;
    try {
      synth.getVoices();
    } catch {
      // Ignore browser voice enumeration errors
    }
    return undefined;
  }, [capabilities.speechSynthesisSupported]);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const clearFinishFallbackTimer = useCallback(() => {
    if (finishFallbackTimerRef.current) {
      window.clearTimeout(finishFallbackTimerRef.current);
      finishFallbackTimerRef.current = null;
    }
  }, []);

  const flushTranscriptRef = useCallback(() => {
    if (transcriptBufferRef.current.submitted) return '';
    const merged = mergeTranscriptBuffers(
      transcriptBufferRef.current.final,
      transcriptBufferRef.current.interim
    );
    transcriptBufferRef.current = { final: '', interim: '', submitted: true };
    if (isMountedRef.current) {
      setLiveTranscript('');
    }
    if (merged) {
      onTranscriptReadyRef.current?.(merged);
    }
    return merged;
  }, []);

  const stopListening = useCallback(() => {
    clearResumeTimer();
    clearFinishFallbackTimer();
    listeningSessionRef.current += 1;
    transcriptBufferRef.current = { final: '', interim: '', submitted: true };

    const activeRec = recognitionRef.current;
    recognitionRef.current = null;
    if (activeRec) {
      try {
        activeRec.onresult = null;
        activeRec.onend = null;
        activeRec.onerror = null;
        activeRec.abort ? activeRec.abort() : activeRec.stop();
      } catch {
        // Ignore already-stopped recognition error
      }
    }
    if (isMountedRef.current) {
      setIsListening(false);
      setLiveTranscript('');
    }
  }, [clearFinishFallbackTimer, clearResumeTimer]);

  const finishListening = useCallback(() => {
    const activeRec = recognitionRef.current;
    if (activeRec) {
      try {
        activeRec.stop();
        // Safety net in case an engine fails to emit `onend` after manual stop
        clearFinishFallbackTimer();
        finishFallbackTimerRef.current = window.setTimeout(() => {
          if (!isMountedRef.current) return;
          if (!transcriptBufferRef.current.submitted) {
            recognitionRef.current = null;
            setIsListening(false);
            flushTranscriptRef();
          }
        }, 400);
        return;
      } catch {
        // Fall through to direct ref flush below
      }
    }
    recognitionRef.current = null;
    if (isMountedRef.current) {
      setIsListening(false);
    }
    flushTranscriptRef();
  }, [clearFinishFallbackTimer, flushTranscriptRef]);

  const stopSpeaking = useCallback(() => {
    clearResumeTimer();
    speechSessionRef.current += 1;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors cleanly
      }
    }
    if (isMountedRef.current) {
      setIsSpeaking(false);
    }
  }, [clearResumeTimer]);

  const startListening = useCallback(
    async (overrideLang, { skipPermissionPrompt = false, hasRetriedFallback = false } = {}) => {
      if (typeof window === 'undefined') return false;

      // Cancel any active TTS audio immediately before mic capture
      stopSpeaking();
      stopListening();
      setVoiceError(null);
      setLiveTranscript('');
      transcriptBufferRef.current = { final: '', interim: '', submitted: false };

      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        setLiveTalkActive(false);
        setVoiceError(mapSpeechErrorToMessage('unsupported', languageRef.current));
        return false;
      }

      const sessionId = ++listeningSessionRef.current;

      // Explicitly prime native browser microphone permission before SpeechRecognition.start()
      if (!skipPermissionPrompt && navigator?.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          try {
            stream.getTracks().forEach((track) => track.stop());
          } catch {
            // Ignore stream track cleanup issues
          }
        } catch (err) {
          if (!isMountedRef.current || listeningSessionRef.current !== sessionId) {
            return false;
          }
          setLiveTalkActive(false);
          setIsListening(false);
          setVoiceError(mapSpeechErrorToMessage(err?.name || 'not-allowed', languageRef.current));
          return false;
        }
      }

      if (!isMountedRef.current || listeningSessionRef.current !== sessionId) {
        return false;
      }

      try {
        const recognition = new SpeechRec();
        recognitionRef.current = recognition;

        const targetLang =
          overrideLang || (languageRef.current === 'en' ? 'en-US' : 'bn-BD');
        recognition.lang = targetLang;
        recognition.interimResults = true;
        recognition.continuous = false;
        recognition.maxAlternatives = 1;

        let retryEnglishOnEnd = false;

        recognition.onstart = () => {
          if (!isMountedRef.current || listeningSessionRef.current !== sessionId) return;
          setIsListening(true);
        };

        recognition.onresult = (event) => {
          if (!isMountedRef.current || listeningSessionRef.current !== sessionId) return;
          let interimChunk = '';
          let finalChunk = '';

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const phrase = res?.[0]?.transcript || '';
            if (res.isFinal) {
              finalChunk += `${phrase} `;
            } else {
              interimChunk += phrase;
            }
          }

          if (finalChunk.trim()) {
            transcriptBufferRef.current.final = mergeTranscriptBuffers(
              transcriptBufferRef.current.final,
              finalChunk
            );
          }
          transcriptBufferRef.current.interim = interimChunk.trim();

          const liveCombined = mergeTranscriptBuffers(
            transcriptBufferRef.current.final,
            transcriptBufferRef.current.interim
          );
          setLiveTranscript(liveCombined);
        };

        recognition.onerror = (event) => {
          if (!isMountedRef.current || listeningSessionRef.current !== sessionId) return;
          const code = String(event?.error || '');

          // Auto-retry once with en-US if bn-BD reports language-not-supported
          if (code === 'language-not-supported' && targetLang === 'bn-BD' && !hasRetriedFallback) {
            retryEnglishOnEnd = true;
            return;
          }

          if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') {
            setLiveTalkActive(false);
          }

          if (code !== 'aborted') {
            setVoiceError(mapSpeechErrorToMessage(code, languageRef.current));
          }
          setIsListening(false);
        };

        recognition.onend = () => {
          if (!isMountedRef.current || listeningSessionRef.current !== sessionId) return;
          clearFinishFallbackTimer();
          recognitionRef.current = null;
          setIsListening(false);

          if (retryEnglishOnEnd) {
            startListening('en-US', {
              skipPermissionPrompt: true,
              hasRetriedFallback: true,
            });
            return;
          }

          flushTranscriptRef();
        };

        recognition.start();
        setIsListening(true);
        return true;
      } catch (err) {
        setLiveTalkActive(false);
        setIsListening(false);
        setVoiceError(mapSpeechErrorToMessage(err?.name || 'unsupported', languageRef.current));
        return false;
      }
    },
    [clearFinishFallbackTimer, flushTranscriptRef, stopListening, stopSpeaking]
  );

  const speakText = useCallback(
    (rawText, { force = false, onFinished } = {}) => {
      if (!capabilities.speechSynthesisSupported || typeof window === 'undefined') {
        onFinished?.();
        return;
      }

      if (!force && !voiceReplyEnabled && !liveTalkRef.current) {
        onFinished?.();
        return;
      }

      const cleaned = stripTextForSpeech(rawText, languageRef.current);
      if (!cleaned) {
        onFinished?.();
        return;
      }

      stopListening();
      stopSpeaking();

      const sessionId = speechSessionRef.current;
      const synth = window.speechSynthesis;
      const targetLang = resolveSpeechLanguageTag(languageRef.current, cleaned);
      const voices = synth.getVoices?.() || [];
      const chosenVoice = pickPreferredSpeechVoice(voices, targetLang);
      const chunks = splitSpeechIntoChunks(cleaned, 180);

      if (chunks.length === 0) {
        onFinished?.();
        return;
      }

      setIsSpeaking(true);

      const speakChunkAt = (index) => {
        if (!isMountedRef.current || speechSessionRef.current !== sessionId) {
          return;
        }

        if (index >= chunks.length) {
          setIsSpeaking(false);
          onFinished?.();
          if (liveTalkRef.current) {
            clearResumeTimer();
            resumeTimerRef.current = window.setTimeout(() => {
              if (isMountedRef.current && liveTalkRef.current) {
                startListening(undefined, { skipPermissionPrompt: true });
              }
            }, 260);
          }
          return;
        }

        try {
          const utterance = new window.SpeechSynthesisUtterance(chunks[index]);
          utterance.lang = targetLang;
          if (chosenVoice) {
            utterance.voice = chosenVoice;
          }
          utterance.rate = targetLang === 'bn-BD' ? 0.98 : 1.02;
          utterance.pitch = 1.0;

          utterance.onend = () => {
            speakChunkAt(index + 1);
          };

          utterance.onerror = () => {
            if (!isMountedRef.current || speechSessionRef.current !== sessionId) return;
            setIsSpeaking(false);
            onFinished?.();
          };

          synth.speak(utterance);
        } catch {
          setIsSpeaking(false);
          onFinished?.();
        }
      };

      speakChunkAt(0);
    },
    [
      capabilities.speechSynthesisSupported,
      clearResumeTimer,
      startListening,
      stopListening,
      stopSpeaking,
      voiceReplyEnabled,
    ]
  );

  const toggleLiveTalk = useCallback(async () => {
    setVoiceError(null);

    if (liveTalkRef.current) {
      liveTalkRef.current = false;
      setLiveTalkActive(false);
      stopListening();
      stopSpeaking();
      return;
    }

    if (typeof window === 'undefined' || !(window.SpeechRecognition || window.webkitSpeechRecognition)) {
      setVoiceError(mapSpeechErrorToMessage('unsupported', languageRef.current));
      return;
    }

    liveTalkRef.current = true;
    setLiveTalkActive(true);
    setVoiceReplyEnabled(true);
    const started = await startListening();
    if (!started && isMountedRef.current) {
      liveTalkRef.current = false;
      setLiveTalkActive(false);
    }
  }, [startListening, stopListening, stopSpeaking]);

  const stopAllVoice = useCallback(() => {
    liveTalkRef.current = false;
    setLiveTalkActive(false);
    stopListening();
    stopSpeaking();
  }, [stopListening, stopSpeaking]);

  // Clean up mic & speech synthesis on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearResumeTimer();
      clearFinishFallbackTimer();
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
      try {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [clearFinishFallbackTimer, clearResumeTimer]);

  return {
    isRecognitionSupported: capabilities.speechRecognitionSupported,
    isSpeechSupported: capabilities.speechSynthesisSupported,
    isListening,
    isSpeaking,
    liveTranscript,
    voiceReplyEnabled,
    setVoiceReplyEnabled,
    liveTalkActive,
    voiceError,
    setVoiceError,
    startListening,
    finishListening,
    stopListening,
    speakText,
    stopSpeaking,
    toggleLiveTalk,
    stopAllVoice,
  };
}
