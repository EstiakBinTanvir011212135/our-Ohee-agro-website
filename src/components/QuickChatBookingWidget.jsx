import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  AudioLines,
  Eye,
  MessageCircle,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useStore } from '../context/StoreContext';
import { useVoiceChat } from '../hooks/useVoiceChat';
import { sendOheeAgroChatMessage } from '../services/geminiChatService';
import { formatPrice, formatWeight } from '../utils/formatters';
import {
  QUICK_SUGGESTION_CHIPS,
  buildMiniCardWhatsAppUrl,
  getInitialAssistantMessage,
} from '../utils/chatWidgetHelpers';
import SafeImage from './common/SafeImage';

export { QUICK_SUGGESTION_CHIPS, buildMiniCardWhatsAppUrl };

export default function QuickChatBookingWidget({ onNavigate, onOpenAnimalDeepLink }) {
  const { language } = useLanguage();
  const {
    cattleList,
    otherLivestock,
    siteConfig,
    contestConfig,
    addInquiry,
  } = useStore();

  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [activeModelLabel, setActiveModelLabel] = useState('Gemini 3.8 Flash');
  const [messages, setMessages] = useState(() => [getInitialAssistantMessage(language)]);

  const containerRef = useRef(null);
  const latestMessageRef = useRef(null);
  const inputRef = useRef(null);
  const handleSendMessageRef = useRef(null);

  const {
    isRecognitionSupported,
    isSpeechSupported,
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
  } = useVoiceChat({
    language,
    onTranscriptReady: (spokenText) => {
      handleSendMessageRef.current?.(spokenText, { fromVoice: true });
    },
  });

  // Sync the untouched welcome greeting when the user toggles language
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id.startsWith('welcome-')) {
        return [getInitialAssistantMessage(language)];
      }
      return prev;
    });
  }, [language]);

  // Close panel on Escape key, halt active voice cleanly, and auto-focus input on open
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === 'Escape') {
        stopAllVoice();
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('keydown', handleEscape);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener('keydown', handleEscape);
      };
    }
    return undefined;
  }, [open, stopAllVoice]);

  // Mirror live voice transcript directly into the chat input box in real time
  useEffect(() => {
    if (isListening && liveTranscript) {
      setInputValue(liveTranscript);
    }
  }, [isListening, liveTranscript]);

  // Scroll smoothly to the newest message header so both text and inline cards stay readable
  useEffect(() => {
    if (open) {
      latestMessageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [messages, isSending, isListening, isSpeaking, open]);

  const storeData = useMemo(
    () => ({
      cattle: cattleList,
      otherLivestock,
      farmConfig: siteConfig,
      contestConfig,
    }),
    [cattleList, otherLivestock, siteConfig, contestConfig]
  );

  const handleCloseDrawer = useCallback(() => {
    stopAllVoice();
    setOpen(false);
  }, [stopAllVoice]);

  const handleResetConversation = () => {
    stopAllVoice();
    setVoiceError(null);
    setMessages([getInitialAssistantMessage(language)]);
    setActiveModelLabel('Gemini 3.8 Flash');
    setInputValue('');
  };

  const handleToggleVoiceReply = () => {
    if (!isSpeechSupported) {
      setVoiceError(
        language === 'bn'
          ? 'এই ব্রাউজারে অডিও স্পিকার আউটপুট সমর্থিত নয়।'
          : 'Speech output is not supported in this browser.'
      );
      return;
    }
    setVoiceReplyEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
      }
      return next;
    });
  };

  const handleMicClick = () => {
    if (isSending) return;
    if (isListening) {
      finishListening();
    } else {
      startListening();
    }
  };

  const handleSendMessage = async (rawText, { fromVoice = false } = {}) => {
    const cleanText = String(rawText ?? inputValue).trim();
    if (!cleanText || isSending) return;

    if (!fromVoice) {
      stopSpeaking();
      stopListening();
    }
    setVoiceError(null);

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: cleanText,
      matchedAnimals: [],
    };

    const historyForGemini = messages
      .filter((m) => !m.id.startsWith('welcome-'))
      .map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsSending(true);

    const useConciseVoiceStyle = Boolean(
      isSpeechSupported && (voiceReplyEnabled || liveTalkActive || fromVoice)
    );

    try {
      const result = await sendOheeAgroChatMessage({
        message: cleanText,
        history: historyForGemini,
        storeData,
        language,
        voiceMode: useConciseVoiceStyle,
      });

      if (result.modelUsed === 'gemini-3.5-flash-lite') {
        setActiveModelLabel('Gemini 3.5 Flash-Lite');
      } else if (result.modelUsed === 'local-rag-fallback') {
        setActiveModelLabel(language === 'bn' ? 'লাইভ ফার্ম ডেটা' : 'Live Farm RAG');
      } else if (result.modelUsed === 'gemini-3.8-flash') {
        setActiveModelLabel('Gemini 3.8 Flash');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'model',
          text: result.reply,
          matchedAnimals: Array.isArray(result.matchedAnimals) ? result.matchedAnimals : [],
          modelUsed: result.modelUsed,
          usedFallback: result.usedFallback,
        },
      ]);

      setIsSending(false);

      if (result.reply && (voiceReplyEnabled || liveTalkActive)) {
        speakText(result.reply);
      }
    } catch {
      const fallbackErr =
        language === 'bn'
          ? 'দুঃখিত, এই মুহূর্তে সংযোগে সমস্যা হচ্ছে। অনুগ্রহ করে সরাসরি হোয়াটসঅ্যাপে যোগাযোগ করুন: +৮৮০ ১৭২৭-৫০৭৭৭৮।'
          : 'Sorry, we could not connect right now. Please message us directly on WhatsApp at +880 1727-507778.';

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-err-${Date.now()}`,
          role: 'model',
          text: fallbackErr,
          matchedAnimals: [],
        },
      ]);
      setIsSending(false);
    }
  };

  handleSendMessageRef.current = handleSendMessage;

  const handleViewAnimalDetails = (animal) => {
    if (!animal?.tagId) return;
    stopAllVoice();
    setOpen(false);
    if (onOpenAnimalDeepLink) {
      onOpenAnimalDeepLink(animal.tagId);
      return;
    }
    const targetPage = animal?.species?.key === 'cattle' ? 'cattle' : 'livestock';
    onNavigate?.(targetPage);
  };

  const handleBookAnimalWhatsApp = (animal) => {
    const nameBn = animal?.name?.bn || animal?.tagId;
    const nameEn = animal?.name?.en || animal?.tagId;
    addInquiry?.({
      type: animal?.species?.key === 'cattle' ? 'cattle' : 'livestock',
      subject: {
        bn: `এআই চ্যাট বুকিং — ${animal?.tagId} (${nameBn})`,
        en: `AI Chat Booking — ${animal?.tagId} (${nameEn})`,
      },
      message: `Customer initiated WhatsApp booking from AI Assistant mini-card for ${animal?.tagId} at ৳${animal?.priceBdt}.`,
      channel: 'whatsapp',
    });
  };

  const uiCopy =
    language === 'bn'
      ? {
          triggerLabel: 'সরাসরি চ্যাট ও বুকিং',
          title: 'ওহি অ্যাগ্রো এআই সহায়ক',
          onlinePrefix: 'অনলাইন',
          resetLabel: 'নতুন চ্যাট শুরু করুন',
          closeLabel: 'চ্যাট বন্ধ করুন',
          inputPlaceholder: 'গরু, দুম্বা, দাম বা কোরবানির প্রশ্ন লিখুন...',
          sendLabel: 'পাঠান',
          viewDetails: 'বিস্তারিত',
          bookNow: 'বুকিং করুন',
          weightHidden: 'কনটেস্টের জন্য গোপন',
          thinking: 'তথ্য যাচাই করা হচ্ছে...',
          quickTipsLabel: 'দ্রুত প্রশ্ন:',
          calcShortcut: 'মাংস ক্যালকুলেটর',
          directWa: 'সরাসরি হোয়াটসঅ্যাপ',
          voiceReplyOn: 'ভয়েস উত্তর চালু',
          voiceReplyOff: 'ভয়েস উত্তর বন্ধ',
          liveTalkLabel: 'কথা বলুন',
          liveTalkActiveLabel: 'লাইভ টক চালু',
          micStartLabel: 'ভয়েস দিয়ে জিজ্ঞাসা করুন',
          micStopLabel: 'শোনা বন্ধ করুন',
          listeningBanner: 'শুনছি... বলুন',
          speakingBanner: 'এআই উত্তর বলছে...',
          stopSpeakingLabel: 'কথা থামান',
        }
      : {
          triggerLabel: 'Quick Chat & Booking',
          title: 'Ohee Agro AI Assistant',
          onlinePrefix: 'Online',
          resetLabel: 'Reset conversation',
          closeLabel: 'Close chat assistant',
          inputPlaceholder: 'Ask about cattle, Dumba, or prices...',
          sendLabel: 'Send message',
          viewDetails: 'View Details',
          bookNow: 'Book on WhatsApp',
          weightHidden: 'Contest Secret',
          thinking: 'Checking live farm inventory...',
          quickTipsLabel: 'Quick Suggestions:',
          calcShortcut: 'Meat Calculator',
          directWa: 'Direct WhatsApp',
          voiceReplyOn: 'Voice Reply ON',
          voiceReplyOff: 'Voice Reply OFF',
          liveTalkLabel: 'Live Talk',
          liveTalkActiveLabel: 'Live Talk ON',
          micStartLabel: 'Speak your question',
          micStopLabel: 'Stop listening',
          listeningBanner: 'Listening... Speak now',
          speakingBanner: 'AI is speaking...',
          stopSpeakingLabel: 'Stop Speaking',
        };

  const showVoiceToolbar = true;

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end gap-3"
    >
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={uiCopy.title}
          className="w-[calc(100vw-2rem)] sm:w-[410px] h-[min(80vh,640px)] bg-white border border-neutral-200 rounded-2xl shadow-[0_24px_60px_rgba(17,24,39,0.14)] flex flex-col overflow-hidden"
        >
          {/* Minimalist Luxury Editorial Header */}
          <header className="bg-white border-b border-neutral-200 shrink-0">
            <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#143D29] text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <h2 className="text-[15px] font-semibold tracking-tight text-[#111827] truncate">
                    {uiCopy.title}
                  </h2>
                </div>
                <div className="mt-1 flex items-center gap-1.5 pl-9 text-xs text-[#6B7280] whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {uiCopy.onlinePrefix} · {activeModelLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleResetConversation}
                  aria-label={uiCopy.resetLabel}
                  title={uiCopy.resetLabel}
                  className="p-2 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  aria-label={uiCopy.closeLabel}
                  title={uiCopy.closeLabel}
                  className="p-2 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {showVoiceToolbar && (
              <div className="px-4 sm:px-5 py-2 bg-[#FAFAFA] border-t border-neutral-100 flex items-center justify-between gap-2">
                {isSpeechSupported ? (
                  <button
                    type="button"
                    onClick={handleToggleVoiceReply}
                    aria-pressed={voiceReplyEnabled}
                    className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      voiceReplyEnabled
                        ? 'text-[#143D29] hover:text-[#0D261A]'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {voiceReplyEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-[#143D29] shrink-0" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-[#6B7280] shrink-0" aria-hidden="true" />
                    )}
                    <span>{voiceReplyEnabled ? uiCopy.voiceReplyOn : uiCopy.voiceReplyOff}</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-[#6B7280] whitespace-nowrap">
                    {language === 'bn' ? 'ভয়েস সার্চ' : 'Voice Search'}
                  </span>
                )}

                <div className="flex items-center gap-1.5 shrink-0">
                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-[#111827] hover:bg-black text-[11.5px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Square className="w-2.5 h-2.5 fill-current shrink-0" aria-hidden="true" />
                      <span>{uiCopy.stopSpeakingLabel}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={toggleLiveTalk}
                    aria-pressed={liveTalkActive}
                    title={
                      isRecognitionSupported
                        ? uiCopy.liveTalkLabel
                        : language === 'bn'
                        ? 'ভয়েস টক চালু করতে ক্লিক করুন'
                        : 'Tap to start Live Talk'
                    }
                    className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11.5px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      liveTalkActive
                        ? 'bg-[#143D29] border-[#143D29] text-white'
                        : 'bg-white border-neutral-200 text-[#111827] hover:border-[#143D29] hover:text-[#143D29]'
                    }`}
                  >
                    <AudioLines className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{liveTalkActive ? uiCopy.liveTalkActiveLabel : uiCopy.liveTalkLabel}</span>
                  </button>
                </div>
              </div>
            )}
          </header>

          {/* Conversation Stream */}
          <div className="flex-1 overflow-y-auto bg-[#FAFAFA] px-4 py-4 space-y-4">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLatest = idx === messages.length - 1;
              const localizeStatus = (rawStatus) => {
                if (language !== 'bn') return rawStatus;
                if (rawStatus === 'Available') return 'প্রস্তুত';
                if (rawStatus === 'Booked') return 'বুকড';
                if (rawStatus === 'Sold') return 'বিক্রিত';
                return rawStatus;
              };

              return (
                <div
                  key={msg.id}
                  ref={isLatest ? latestMessageRef : null}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'bg-[#143D29] text-white rounded-br-sm'
                        : 'bg-white border border-neutral-200 text-[#111827] rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* 1-Tap Quick Suggestion Chips immediately below welcome greeting */}
                  {idx === 0 && messages.length === 1 && !isSending && (
                    <div className="mt-3 w-full space-y-1.5">
                      <p className="text-[11px] font-medium text-[#6B7280] px-0.5">
                        {uiCopy.quickTipsLabel}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_SUGGESTION_CHIPS.map((chip) => {
                          const chipLabel = language === 'bn' ? chip.bn : chip.en;
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => handleSendMessage(chipLabel)}
                              className="text-left text-xs font-medium text-[#111827] bg-white border border-neutral-200 hover:border-[#143D29] hover:text-[#143D29] rounded-xl px-3 py-2 transition-colors cursor-pointer"
                            >
                              {chipLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Inline Interactive Animal Booking Mini-Cards */}
                  {!isUser && Array.isArray(msg.matchedAnimals) && msg.matchedAnimals.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      {msg.matchedAnimals.slice(0, 3).map((animal) => {
                        const animalName =
                          language === 'bn'
                            ? animal.name?.bn || animal.name?.en
                            : animal.name?.en || animal.name?.bn;
                        const breedName =
                          language === 'bn'
                            ? animal.breed?.bn || animal.breed?.en
                            : animal.breed?.en || animal.breed?.bn;
                        const isMasked = animal.liveWeightKg === 'HIDDEN_FOR_CONTEST';
                        const weightDisplay = isMasked
                          ? uiCopy.weightHidden
                          : formatWeight(animal.liveWeightKg, language);
                        const priceDisplay = formatPrice(animal.priceBdt, language);
                        const waUrl = buildMiniCardWhatsAppUrl(
                          animal,
                          language,
                          siteConfig?.whatsappNumber || '8801727507778'
                        );

                        return (
                          <article
                            key={`${msg.id}-${animal.tagId}`}
                            className="bg-white border border-neutral-200 rounded-xl p-2.5 transition-colors hover:border-neutral-300"
                          >
                            <div className="flex items-start gap-3">
                              <SafeImage
                                src={animal.photoUrl}
                                alt={`${animal.tagId} ${animalName}`}
                                fallbackTitle={animal.tagId}
                                className="w-15 h-15 rounded-lg object-cover object-center shrink-0 bg-neutral-100"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-[#143D29] tabular-nums">
                                    {animal.tagId}
                                  </span>
                                  <span className="text-xs font-semibold text-[#111827] tabular-nums">
                                    {priceDisplay}
                                  </span>
                                </div>
                                <h3 className="text-[13px] font-semibold text-[#111827] truncate mt-0.5">
                                  {animalName}
                                </h3>
                                <p className="text-[11.5px] text-[#6B7280] truncate mt-0.5 tabular-nums">
                                  {breedName} · {weightDisplay} · {localizeStatus(animal.status)}
                                </p>
                              </div>
                            </div>

                            <div className="mt-2 pt-2 border-t border-neutral-100 grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => handleViewAnimalDetails(animal)}
                                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 hover:border-[#143D29] text-[12px] font-medium text-[#111827] hover:text-[#143D29] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>{uiCopy.viewDetails}</span>
                              </button>
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => handleBookAnimalWhatsApp(animal)}
                                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#143D29] hover:bg-[#0D261A] text-[12px] font-medium text-white transition-colors whitespace-nowrap"
                              >
                                <span>{uiCopy.bookNow}</span>
                                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              </a>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start">
                <div className="bg-white border border-neutral-200 rounded-2xl rounded-bl-sm px-4 py-2.5 text-xs text-[#6B7280]">
                  {uiCopy.thinking}
                </div>
              </div>
            )}
          </div>

          {/* Live Voice Feedback Strips (Listening soundwave, Active Speech, or Mic Notice) */}
          {(isListening || isSpeaking || voiceError) && (
            <div className="bg-white border-t border-neutral-200 px-4 py-2 space-y-1.5 shrink-0">
              {isListening && (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex items-center gap-0.5 h-4 shrink-0" aria-hidden="true">
                      <span className="w-0.5 h-3.5 rounded-full bg-emerald-600 animate-voice-bar-1" />
                      <span className="w-0.5 h-4 rounded-full bg-emerald-600 animate-voice-bar-2" />
                      <span className="w-0.5 h-3 rounded-full bg-emerald-600 animate-voice-bar-3" />
                      <span className="w-0.5 h-3.5 rounded-full bg-emerald-600 animate-voice-bar-4" />
                    </span>
                    <span className="font-medium text-[#143D29] shrink-0">
                      {uiCopy.listeningBanner}
                    </span>
                    {liveTranscript && (
                      <span className="text-[#4B5563] truncate">“{liveTranscript}”</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={finishListening}
                    className="text-[11px] font-medium text-[#6B7280] hover:text-[#111827] shrink-0 cursor-pointer"
                  >
                    {uiCopy.micStopLabel}
                  </button>
                </div>
              )}

              {isSpeaking && !isListening && (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0 text-[#143D29] font-medium">
                    <span className="flex items-center gap-0.5 h-3.5 shrink-0" aria-hidden="true">
                      <span className="w-0.5 h-3 rounded-full bg-[#143D29] animate-voice-bar-1" />
                      <span className="w-0.5 h-3.5 rounded-full bg-[#143D29] animate-voice-bar-2" />
                      <span className="w-0.5 h-2.5 rounded-full bg-[#143D29] animate-voice-bar-3" />
                    </span>
                    <span className="truncate">{uiCopy.speakingBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-black text-white text-[11px] font-medium shrink-0 cursor-pointer transition-colors"
                  >
                    <Square className="w-2.5 h-2.5 fill-current shrink-0" aria-hidden="true" />
                    <span>{uiCopy.stopSpeakingLabel}</span>
                  </button>
                </div>
              )}

              {voiceError && (
                <div className="flex items-start justify-between gap-2 text-[11.5px] leading-relaxed text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
                  <span>{voiceError}</span>
                  <button
                    type="button"
                    onClick={() => setVoiceError(null)}
                    aria-label={uiCopy.closeLabel}
                    className="text-amber-700 hover:text-amber-950 shrink-0 mt-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Input Composer & Quiet Quick Shortcuts */}
          <div className="bg-white border-t border-neutral-200 p-3 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="ohee-ai-chat-input" className="sr-only">
                {uiCopy.inputPlaceholder}
              </label>
              <input
                id="ohee-ai-chat-input"
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={isListening ? uiCopy.listeningBanner : uiCopy.inputPlaceholder}
                disabled={isSending}
                className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 text-[13.5px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#143D29] transition-colors"
              />
              <button
                type="button"
                onClick={handleMicClick}
                disabled={isSending}
                aria-pressed={isListening}
                aria-label={isListening ? uiCopy.micStopLabel : uiCopy.micStartLabel}
                title={
                  isListening
                    ? uiCopy.micStopLabel
                    : isRecognitionSupported
                    ? uiCopy.micStartLabel
                    : language === 'bn'
                    ? 'ভয়েস ইনপুট (Chrome/Edge বা নতুন ট্যাবে চালু করুন)'
                    : 'Voice input (click or open in New Tab if blocked)'
                }
                className={`relative h-10 w-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isListening
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-neutral-200 text-[#111827] hover:border-[#143D29] hover:text-[#143D29]'
                }`}
              >
                {isListening ? (
                  <>
                    <span
                      className="absolute inset-0 rounded-xl animate-ping bg-emerald-500/35 pointer-events-none"
                      aria-hidden="true"
                    />
                    <MicOff className="w-4 h-4 relative z-10" aria-hidden="true" />
                  </>
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="submit"
                disabled={isSending || !inputValue.trim()}
                aria-label={uiCopy.sendLabel}
                className="h-10 w-10 rounded-xl bg-[#143D29] hover:bg-[#0D261A] disabled:bg-neutral-200 disabled:text-neutral-400 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-2 px-1 flex items-center justify-between text-[11.5px] text-[#6B7280]">
              <button
                type="button"
                onClick={() => {
                  stopAllVoice();
                  setOpen(false);
                  onNavigate?.('calculator');
                }}
                className="hover:text-[#143D29] transition-colors cursor-pointer"
              >
                {uiCopy.calcShortcut}
              </button>
              <a
                href={siteConfig?.whatsappUrl || 'https://wa.me/8801727507778'}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#143D29] transition-colors inline-flex items-center gap-1"
              >
                <span>{uiCopy.directWa}</span>
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Minimalist Pill Trigger */}
      <button
        type="button"
        onClick={() => {
          if (open) {
            stopAllVoice();
          }
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-label={open ? uiCopy.closeLabel : uiCopy.triggerLabel}
        className="h-11 px-4 rounded-full bg-white hover:bg-[#FAFAFA] text-[#111827] border border-neutral-200 shadow-[0_8px_28px_rgba(17,24,39,0.12)] hover:border-[#143D29]/40 inline-flex items-center gap-2.5 transition-all cursor-pointer active:scale-[0.98]"
      >
        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
        </span>
        <span className="text-[13px] font-medium tracking-tight whitespace-nowrap">
          {uiCopy.triggerLabel}
        </span>
        {open ? (
          <X className="w-4 h-4 text-[#6B7280] shrink-0" aria-hidden="true" />
        ) : (
          <MessageCircle className="w-4 h-4 text-[#143D29] shrink-0" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
