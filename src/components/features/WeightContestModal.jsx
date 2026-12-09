import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, ExternalLink, Scale, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { findAnimalByTag } from '../../utils/viralContestHelpers';
import { formatLocalizedNumber } from '../../utils/formatters';
import SafeImage from '../common/SafeImage';

export default function WeightContestModal({ onClose }) {
  const { language, t } = useLanguage();
  const { contestConfig, cattleList, otherLivestock, siteConfig, submitContestGuess } = useStore();
  const copy = t.viralFeatures.contestModal;

  const matched = findAnimalByTag(contestConfig.featuredAnimalTag, cattleList, otherLivestock);
  const animal = matched?.animal || null;
  const tagText = animal?.tag || animal?.tagId || contestConfig.featuredAnimalTag;
  const animalName =
    animal?.name?.[language] || animal?.[`name_${language}`] || animal?.name_en || tagText;
  const animalBreed =
    animal?.breed?.[language] || animal?.[`breed_${language}`] || animal?.breed_en || '';
  const prizeText = contestConfig.prizeTitle?.[language] || contestConfig.prizeTitle?.en || '';

  const [guessedWeightKg, setGuessedWeightKg] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [formError, setFormError] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const weightNum = Number(guessedWeightKg);
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();

    if (!Number.isFinite(weightNum) || weightNum <= 0 || !cleanName || cleanPhone.length < 6) {
      setFormError(true);
      return;
    }

    setFormError(false);
    const record = submitContestGuess({
      animalTag: tagText,
      customerName: cleanName,
      customerPhone: cleanPhone,
      guessedWeightKg: weightNum,
    });
    setSubmittedRecord(record);
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-[#0F271D]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="weight-contest-modal-title"
        data-testid="weight-contest-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF9F6] rounded-2xl border-2 border-[#D4A373] max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 z-10 bg-[#1B4332] text-[#FAF9F6] px-5 py-3.5 flex items-center justify-between gap-4 border-b border-[#D4A373]/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#D4A373] text-[#1B4332] flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#D4A373] font-display-en tabular-nums">
                {tagText} {animalBreed ? `· ${animalBreed}` : ''}
              </p>
              <h2
                id="weight-contest-modal-title"
                className="text-base sm:text-lg font-bold text-[#FAF9F6] truncate"
              >
                {copy.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeBtn}
            className="w-8 h-8 rounded-lg border border-[#FAF9F6]/20 flex items-center justify-center text-[#FAF9F6] hover:bg-[#FAF9F6]/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Featured Animal Summary Strip (Strictly NO exact weight exposed!) */}
          <div className="bg-white rounded-xl border border-[#1B4332]/12 p-3.5 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-32 h-36 sm:h-24 rounded-lg overflow-hidden bg-[#1B4332]/10 shrink-0">
              <SafeImage
                src={animal?.image}
                alt={animalName}
                fallbackTitle={animalName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0 text-center sm:text-left">
              <p className="text-xs font-bold text-[#9C6B3B]">{tagText}</p>
              <h3 className="text-base font-bold text-[#1B4332] truncate">{animalName}</h3>
              <p className="text-xs text-[#1F2937]/75 mt-0.5">{animalBreed}</p>
              <p className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-md bg-[#D4A373]/20 text-[#1B4332] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-[#9C6B3B]" aria-hidden="true" />
                <span>
                  {copy.prizeTitle}: {prizeText}
                </span>
              </p>
            </div>
          </div>

          {!submittedRecord ? (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <p className="text-xs sm:text-sm text-[#1F2937]/80 leading-relaxed">{copy.subtitle}</p>

              <div>
                <label
                  htmlFor="contest-guess-weight"
                  className="block text-xs font-bold text-[#1B4332] mb-1.5"
                >
                  {copy.guessLabel}
                </label>
                <div className="relative">
                  <Scale
                    className="w-4 h-4 text-[#9C6B3B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="contest-guess-weight"
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={guessedWeightKg}
                    onChange={(e) => setGuessedWeightKg(e.target.value)}
                    placeholder={copy.guessPlaceholder}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border-2 border-[#1B4332]/20 text-base font-bold text-[#1B4332] tabular-nums focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="contest-customer-name"
                    className="block text-xs font-semibold text-[#1B4332] mb-1.5"
                  >
                    {copy.nameLabel}
                  </label>
                  <input
                    id="contest-customer-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1B4332]/18 text-sm text-[#1F2937] focus:outline-none focus:border-[#1B4332]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contest-customer-phone"
                    className="block text-xs font-semibold text-[#1B4332] mb-1.5"
                  >
                    {copy.phoneLabel}
                  </label>
                  <input
                    id="contest-customer-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={copy.phonePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1B4332]/18 text-sm text-[#1F2937] tabular-nums focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-4 py-2.5"
                >
                  {copy.validationError}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1B4332] text-[#FAF9F6] text-sm font-bold hover:bg-[#143326] transition-colors cursor-pointer"
              >
                <Award className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                <span>{copy.submitBtn}</span>
              </button>
            </form>
          ) : (
            <div
              data-testid="contest-submission-success"
              className="rounded-2xl bg-[#1B4332] text-[#FAF9F6] p-5 sm:p-6 space-y-4 border border-[#D4A373]/40"
            >
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#D4A373] text-[#1B4332] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#D4A373]">{copy.successBadge}</p>
                  <h3 className="text-lg font-bold text-[#FAF9F6] mt-0.5">{copy.successTitle}</h3>
                  <p className="text-xs text-[#FAF9F6]/80 mt-1 leading-relaxed">{copy.successDesc}</p>
                </div>
              </div>

              <div className="rounded-xl bg-[#143326] border border-[#FAF9F6]/15 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="text-[#FAF9F6]/75">{copy.submittedSummaryLabel}:</span>
                <span className="font-bold text-[#D4A373] tabular-nums">
                  {submittedRecord.customerName} ·{' '}
                  {formatLocalizedNumber(submittedRecord.guessedWeightKg, language)}{' '}
                  {t.meta.kg}
                </span>
              </div>

              <div className="rounded-xl bg-[#D4A373]/18 border border-[#D4A373]/50 p-4 space-y-2.5">
                <p className="text-sm font-bold text-[#D4A373]">{copy.doubleChanceTitle}</p>
                <p className="text-xs text-[#FAF9F6]/85 leading-relaxed">{copy.doubleChanceDesc}</p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href={contestConfig.facebookPostUrl || siteConfig.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4A373] text-[#1B4332] text-xs sm:text-sm font-bold hover:bg-[#DFB78C] transition-colors"
                  >
                    <span>{copy.facebookCtaBtn}</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-[#FAF9F6]/25 text-[#FAF9F6] text-xs font-semibold hover:bg-[#FAF9F6]/10 transition-colors cursor-pointer"
                  >
                    {copy.anotherGuessBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
