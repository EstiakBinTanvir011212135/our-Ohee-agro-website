import React, { useMemo, useState } from 'react';
import { Calendar, Check, Clock, Copy, ExternalLink, MessageCircle, Video, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppLink } from '../../utils/farmFilters';
import { buildVideoCallScheduleMessage } from '../../utils/qurbaniCalculator';

export default function VideoCallSchedulerModal({ animal, animalType = 'cattle', onClose }) {
  const { language, t } = useLanguage();
  const { siteConfig, addInquiry } = useStore();
  const copy = t.viralFeatures.videoCall;

  const [selectedDay, setSelectedDay] = useState('today');
  const [selectedSlot, setSelectedSlot] = useState('afternoon');
  const [customerName, setCustomerName] = useState('');
  const [copied, setCopied] = useState(false);

  const tagText = animal?.tag || animal?.tagId || '#OA-101';
  const animalName =
    animal?.name?.[language] || animal?.[`name_${language}`] || animal?.name_en || '';

  const message = useMemo(
    () =>
      buildVideoCallScheduleMessage({
        tagId: tagText,
        animalName,
        dayLabel: copy.days[selectedDay],
        slotLabel: copy.slots[selectedSlot],
        customerName,
        language,
      }),
    [tagText, animalName, selectedDay, selectedSlot, customerName, copy, language]
  );

  const logVideoInquiry = (channel) => {
    addInquiry({
      type: animalType === 'cattle' ? 'cattle' : 'livestock',
      customerName:
        customerName.trim() || (language === 'bn' ? 'লাইভ ভিডিও কল ভিজিটর' : 'Video Call Visitor'),
      customerPhone: '—',
      subject: {
        bn: `লাইভ ভিডিও কল ও ডিজিটাল স্কেল চেক: ${tagText} (${copy.days[selectedDay]} · ${copy.slots[selectedSlot]})`,
        en: `Live Video Call & Scale Check: ${tagText} (${copy.days[selectedDay]} · ${copy.slots[selectedSlot]})`,
      },
      message,
      channel,
    });
  };

  const handleCopyForMessenger = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(message);
      }
    } catch {
      // Clipboard blocked in sandboxed iframe; confirmation state still renders.
    }
    logVideoInquiry('facebook');
    setCopied(true);
    setTimeout(() => setCopied(false), 4500);
  };

  const dayOptions = [
    { key: 'today', label: copy.days.today },
    { key: 'tomorrow', label: copy.days.tomorrow },
  ];

  const slotOptions = [
    { key: 'morning', label: copy.slots.morning },
    { key: 'afternoon', label: copy.slots.afternoon },
    { key: 'night', label: copy.slots.night },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0F271D]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-call-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF9F6] rounded-2xl border border-[#1B4332]/15 max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#1B4332]/12 px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#1B4332] text-[#D4A373] flex items-center justify-center shrink-0">
              <Video className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#9C6B3B] tabular-nums">{tagText}</p>
              <h2 id="video-call-modal-title" className="text-base sm:text-lg font-bold text-[#1B4332]">
                {copy.modalTitle}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeBtn}
            className="w-8 h-8 rounded-lg border border-[#1B4332]/15 flex items-center justify-center text-[#1F2937] hover:bg-[#1B4332]/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-[#1F2937]/75 leading-relaxed">{copy.modalSubtitle}</p>

          {/* Day Selection */}
          <div>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] mb-2">
              <Calendar className="w-3.5 h-3.5 text-[#9C6B3B]" aria-hidden="true" />
              <span>{copy.dayLabel}</span>
            </span>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label={copy.dayLabel}>
              {dayOptions.map((opt) => {
                const active = selectedDay === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedDay(opt.key)}
                    aria-pressed={active}
                    className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B4332] text-[#FAF9F6]'
                        : 'bg-white text-[#1B4332] border border-[#1B4332]/15 hover:border-[#1B4332]/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Slot Selection */}
          <div>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] mb-2">
              <Clock className="w-3.5 h-3.5 text-[#9C6B3B]" aria-hidden="true" />
              <span>{copy.slotLabel}</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="group" aria-label={copy.slotLabel}>
              {slotOptions.map((opt) => {
                const active = selectedSlot === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedSlot(opt.key)}
                    aria-pressed={active}
                    className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B4332] text-[#FAF9F6]'
                        : 'bg-white text-[#1B4332] border border-[#1B4332]/15 hover:border-[#1B4332]/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Name */}
          <div>
            <label
              htmlFor="video-call-name"
              className="block text-xs font-semibold text-[#1B4332] mb-1.5"
            >
              {copy.nameLabel}
            </label>
            <input
              id="video-call-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={copy.namePlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#1B4332]/18 text-sm text-[#1F2937] focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          {/* Message Preview */}
          <div className="bg-[#1B4332] text-[#FAF9F6] rounded-xl p-4 space-y-3">
            <div>
              <span className="text-[11px] font-semibold text-[#D4A373] block mb-1">
                {copy.previewLabel}
              </span>
              <p
                data-testid="video-call-preview-msg"
                className="text-xs text-[#FAF9F6]/90 bg-[#143326] rounded-lg p-3 border border-[#FAF9F6]/12 whitespace-pre-line leading-relaxed"
              >
                {message}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={buildWhatsAppLink(message, siteConfig.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => logVideoInquiry('whatsapp')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4A373] text-[#1B4332] text-xs sm:text-sm font-bold hover:bg-[#DFB78C] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>{copy.sendWhatsappBtn}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyForMessenger}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FAF9F6]/12 border border-[#FAF9F6]/25 text-[#FAF9F6] text-xs sm:text-sm font-semibold hover:bg-[#FAF9F6]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                )}
                <span>{copy.copyMessengerBtn}</span>
              </button>
            </div>

            {copied && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#D4A373]">
                <span>{copy.copiedNotice}</span>
                <a
                  href={siteConfig.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold inline-flex items-center gap-1"
                >
                  <span>{copy.openFacebookLink}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
