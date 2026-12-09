import React, { useState } from 'react';
import { Check, Copy, Download, ExternalLink, MessageCircle, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { formatPrice, formatWeight } from '../../utils/formatters';
import { buildWhatsAppLink } from '../../utils/farmFilters';
import { renderShowcaseCardDataUrl } from '../../utils/shareCardCanvas';
import SafeImage from '../common/SafeImage';

export default function ShareCardModal({ animal, weightHidden = false, onClose }) {
  const { language, t } = useLanguage();
  const { siteConfig } = useStore();
  const copy = t.viralFeatures.shareCard;

  const [format, setFormat] = useState('square');
  const [buyerName, setBuyerName] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [captionCopied, setCaptionCopied] = useState(false);

  const tagText = animal?.tag || animal?.tagId || '#OA-101';
  const rawTagClean = String(tagText).replace(/^#/, '');
  const animalName =
    animal?.name?.[language] || animal?.[`name_${language}`] || animal?.name_en || '';
  const animalBreed =
    animal?.breed?.[language] || animal?.[`breed_${language}`] || animal?.breed_en || '';
  const animalTeeth =
    animal?.teeth?.[language] || animal?.[`teeth_${language}`] || animal?.teeth_en || '';
  const weightText = weightHidden
    ? t.viralFeatures.contestHiddenWeightLabel
    : formatWeight(animal?.liveWeightKg || 0, language);
  const priceText = formatPrice(animal?.priceBdt ?? animal?.priceBDT ?? 0, language);

  const socialCaption =
    language === 'bn'
      ? `আলহামদুলিল্লাহ! ওহি অ্যাগ্রো (Ohee Agro) থেকে কোরবানির জন্য নির্বাচন করলাম ${tagText} — ${animalName} (জাত: ${animalBreed}, লাইভ ওজন: ${weightText})। ১০০% প্রাকৃতিক ও হরমোনমুক্ত খামার। দেখুন: ${siteConfig.facebookUrl}`
      : `Alhamdulillah! Selected ${tagText} — ${animalName} (Breed: ${animalBreed}, Live Weight: ${weightText}) from Ohee Agro — 100% Organic & Hormone-Free. Explore: ${siteConfig.facebookUrl}`;

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const dataUrl = await renderShowcaseCardDataUrl({
        animal,
        language,
        format,
        buyerName,
        weightHidden,
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `ohee-agro-${rawTagClean.toLowerCase()}-${format}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 4500);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyCaption = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(socialCaption);
      }
    } catch {
      // Ignore clipboard permission errors in sandbox.
    }
    setCaptionCopied(true);
    setTimeout(() => setCaptionCopied(false), 4500);
  };

  const isStory = format === 'story';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0F271D]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-card-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF9F6] rounded-2xl border border-[#1B4332]/15 max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#1B4332]/12 px-5 py-3.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#9C6B3B]">{tagText}</p>
            <h2 id="share-card-modal-title" className="text-base sm:text-lg font-bold text-[#1B4332]">
              {copy.modalTitle}
            </h2>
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

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Branded Digital Poster Preview */}
          <div className="lg:col-span-7 flex justify-center bg-white rounded-2xl border border-[#1B4332]/12 p-4 sm:p-5">
            <div
              data-testid="showcase-card-preview"
              data-format={format}
              className={`w-full rounded-2xl bg-gradient-to-br from-[#0F271D] via-[#1B4332] to-[#10291E] text-[#FAF9F6] border-2 border-[#D4A373]/50 p-5 flex flex-col justify-between shadow-xl transition-all ${
                isStory ? 'max-w-[300px] min-h-[500px]' : 'max-w-[440px] min-h-[420px]'
              }`}
            >
              {/* Poster Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold text-[#D4A373] block">
                    {language === 'bn'
                      ? 'ওহি অ্যাগ্রো · ১০০% অর্গানিক খামার'
                      : 'OHEE AGRO · 100% ORGANIC FARM'}
                  </span>
                  <span className="font-display-en text-xl font-bold tracking-tight block">
                    Ohee Agro
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#D4A373] text-[#1B4332] text-xs font-bold font-display-en tabular-nums shrink-0">
                  {tagText}
                </span>
              </div>

              {/* Poster Image */}
              <div
                className={`my-3.5 rounded-xl overflow-hidden border border-[#D4A373]/50 bg-[#143326] ${
                  isStory ? 'h-48' : 'h-44 sm:h-48'
                }`}
              >
                <SafeImage
                  src={animal?.image}
                  alt={animalName}
                  fallbackTitle={animalName}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Poster Details */}
              <div className="space-y-2.5">
                {buyerName.trim() && (
                  <p className="text-xs font-bold text-[#D4A373]">
                    {language === 'bn'
                      ? `নির্বাচন করেছেন: ${buyerName.trim()}`
                      : `Selected by: ${buyerName.trim()}`}
                  </p>
                )}

                <h3 className="text-base sm:text-lg font-bold leading-snug text-[#FAF9F6]">
                  {animalName}
                </h3>

                <dl className="grid grid-cols-3 gap-2 rounded-xl bg-[#FAF9F6]/8 border border-[#D4A373]/30 p-2.5 text-[11px]">
                  <div>
                    <dt className="text-[#D4A373]">{language === 'bn' ? 'জাত' : 'Breed'}</dt>
                    <dd className="font-bold text-[#FAF9F6] truncate mt-0.5">{animalBreed}</dd>
                  </div>
                  <div>
                    <dt className="text-[#D4A373]">{language === 'bn' ? 'লাইভ ওজন' : 'Weight'}</dt>
                    <dd className="font-bold text-[#FAF9F6] tabular-nums mt-0.5">{weightText}</dd>
                  </div>
                  <div>
                    <dt className="text-[#D4A373]">{language === 'bn' ? 'বয়স / মূল্য' : 'Age / Price'}</dt>
                    <dd className="font-bold text-[#FAF9F6] tabular-nums truncate mt-0.5">
                      {isStory ? priceText : `${animalTeeth.split(' ')[0]} · ${priceText}`}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-xl bg-[#D4A373] text-[#1B4332] px-3.5 py-2.5 text-xs font-bold leading-snug">
                  {copy.signatureLine}
                </div>
              </div>

              <p className="text-[10px] text-[#FAF9F6]/70 mt-3 pt-2 border-t border-[#FAF9F6]/12 font-display-en">
                {siteConfig.facebookHandle} · Tarakandi, Jamalpur
              </p>
            </div>
          </div>

          {/* Poster Controls & Download/Share Actions */}
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs sm:text-sm text-[#1F2937]/75 leading-relaxed">{copy.modalSubtitle}</p>

            {/* Format Selector */}
            <div>
              <span className="block text-xs font-semibold text-[#1B4332] mb-2">
                {copy.formatLabel}
              </span>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={copy.formatLabel}>
                <button
                  type="button"
                  onClick={() => setFormat('square')}
                  aria-pressed={format === 'square'}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    format === 'square'
                      ? 'bg-[#1B4332] text-[#FAF9F6]'
                      : 'bg-white text-[#1B4332] border border-[#1B4332]/15 hover:border-[#1B4332]/40'
                  }`}
                >
                  {copy.squareLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('story')}
                  aria-pressed={format === 'story'}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    format === 'story'
                      ? 'bg-[#1B4332] text-[#FAF9F6]'
                      : 'bg-white text-[#1B4332] border border-[#1B4332]/15 hover:border-[#1B4332]/40'
                  }`}
                >
                  {copy.storyLabel}
                </button>
              </div>
            </div>

            {/* Optional Buyer Name */}
            <div>
              <label
                htmlFor="share-buyer-name"
                className="block text-xs font-semibold text-[#1B4332] mb-1.5"
              >
                {copy.buyerInputLabel}
              </label>
              <input
                id="share-buyer-name"
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder={copy.buyerInputPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#1B4332]/18 text-sm text-[#1F2937] focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            {/* Primary Download & Social Share Buttons */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1B4332] text-[#FAF9F6] text-xs sm:text-sm font-bold hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                <span>{isDownloading ? copy.downloadingBtn : copy.downloadBtn}</span>
              </button>

              <a
                href={buildWhatsAppLink(socialCaption, siteConfig.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4A373] text-[#1B4332] text-xs sm:text-sm font-bold hover:bg-[#DFB78C] transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>{copy.shareWhatsappBtn}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyCaption}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-[#1B4332]/20 text-[#1B4332] text-xs sm:text-sm font-semibold hover:bg-[#1B4332]/5 transition-colors cursor-pointer"
              >
                {captionCopied ? (
                  <Check className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-[#9C6B3B]" aria-hidden="true" />
                )}
                <span>{copy.shareFacebookBtn}</span>
              </button>
            </div>

            {downloaded && (
              <div className="rounded-xl bg-[#1B4332]/10 border border-[#1B4332]/20 p-3 text-xs font-semibold text-[#1B4332] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#9C6B3B] shrink-0" aria-hidden="true" />
                <span>{copy.downloadReadyMsg}</span>
              </div>
            )}

            {captionCopied && (
              <div className="rounded-xl bg-[#D4A373]/20 border border-[#D4A373]/40 p-3 text-xs font-semibold text-[#1B4332] space-y-1">
                <p>{copy.copiedCaptionMsg}</p>
                <a
                  href={siteConfig.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline font-bold"
                >
                  <span>{siteConfig.facebookHandle}</span>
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
