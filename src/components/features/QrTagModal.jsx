import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Printer, QrCode, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { buildAnimalDeepLinkUrl, normalizeAnimalTag, stripTagHash } from '../../utils/viralContestHelpers';
import { generateQrCodeDataUrl, renderQrEarTagPng } from '../../utils/qrTagCanvas';

export default function QrTagModal({ animal, onClose }) {
  const { language, t } = useLanguage();
  const copy = t.viralFeatures.qrTag;

  const rawTagClean = stripTagHash(animal?.tag || animal?.tagId || animal?.rawTag || 'OA-101');
  const tagText = normalizeAnimalTag(rawTagClean);
  const animalName =
    animal?.name?.[language] || animal?.[`name_${language}`] || animal?.name_en || '';
  const animalBreed =
    animal?.breed?.[language] || animal?.[`breed_${language}`] || animal?.breed_en || '';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://oheeagro.com';
  const deepLinkUrl = buildAnimalDeepLinkUrl(rawTagClean, origin);

  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    generateQrCodeDataUrl(deepLinkUrl)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Handled cleanly if QR fails to render
      });
    return () => {
      active = false;
    };
  }, [deepLinkUrl]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDownloadPng = async () => {
    setIsDownloading(true);
    try {
      const { tagPngDataUrl } = await renderQrEarTagPng({
        tag: tagText,
        breedText: animalBreed,
        animalName,
        origin,
      });
      const link = document.createElement('a');
      link.href = tagPngDataUrl;
      link.download = `ohee-agro-ear-tag-${rawTagClean.toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyDeepLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(deepLinkUrl);
      }
    } catch {
      // Ignore sandbox clipboard errors
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const handlePrintTag = () => {
    if (typeof window !== 'undefined' && window.print) {
      window.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#0F271D]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-tag-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF9F6] rounded-2xl border border-[#1B4332]/15 max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#1B4332]/12 px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#1B4332] text-[#D4A373] flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#9C6B3B] font-display-en tabular-nums">{tagText}</p>
              <h2 id="qr-tag-modal-title" className="text-base sm:text-lg font-bold text-[#1B4332] truncate">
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

        <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* 3.5in x 5in (7:10) Waterproof-Laminate Farm Ear-Tag Preview */}
          <div className="md:col-span-6 flex justify-center bg-white rounded-2xl border border-[#1B4332]/12 p-4">
            <div
              data-printable-qr-tag="true"
              data-testid="qr-ear-tag-card"
              className="w-full max-w-[294px] aspect-[7/10] bg-white rounded-2xl border-[5px] border-[#1B4332] ring-2 ring-inset ring-[#D4A373] p-4 flex flex-col items-center justify-between text-center shadow-lg"
            >
              {/* Punch-hole cut guide */}
              <div
                aria-hidden="true"
                className="w-4 h-4 rounded-full border-2 border-[#1B4332] bg-[#FAF9F6] shrink-0"
              />

              {/* Brand Header */}
              <div className="w-full rounded-xl bg-[#1B4332] px-3 py-2.5 text-[#FAF9F6]">
                <p className="font-display-en text-lg font-extrabold tracking-tight leading-none">
                  OHEE AGRO
                </p>
                <p className="text-[10px] font-bold text-[#D4A373] tracking-wider uppercase mt-1">
                  100% Organic · Tarakandi, Jamalpur
                </p>
              </div>

              {/* Bold Tag ID & Breed */}
              <div>
                <p className="font-display-en text-3xl font-black text-[#1B4332] tracking-tight tabular-nums leading-none">
                  {tagText}
                </p>
                <p className="text-xs font-bold text-[#1F2937] mt-1 line-clamp-1">
                  {animalBreed}
                </p>
              </div>

              {/* Scannable QR Code Frame */}
              <div className="p-2 rounded-xl border-2 border-[#1B4332] bg-white">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${tagText}`}
                    className="w-36 h-36 object-contain block"
                  />
                ) : (
                  <div className="w-36 h-36 flex items-center justify-center bg-[#FAF9F6] text-xs text-[#1B4332]/60">
                    QR...
                  </div>
                )}
              </div>

              {/* Dual-language Scan Callout */}
              <div className="w-full rounded-xl bg-[#FAF9F6] border border-[#D4A373] px-2.5 py-2">
                <p className="text-[10px] font-bold text-[#1B4332] leading-snug">
                  {copy.scanHeadlineBn}
                </p>
                <p className="text-[9px] font-bold text-[#9C6B3B] font-display-en leading-snug mt-0.5">
                  {copy.scanHeadlineEn}
                </p>
              </div>
            </div>
          </div>

          {/* Right Controls: Deep Link + PNG Download + Direct Print */}
          <div className="md:col-span-6 space-y-4">
            <p className="text-xs sm:text-sm text-[#1F2937]/75 leading-relaxed">
              {copy.modalSubtitle}
            </p>

            <div className="bg-white rounded-xl border border-[#1B4332]/12 p-3.5 space-y-2">
              <p className="text-xs font-bold text-[#1B4332]">{copy.deepLinkLabel}</p>
              <div className="bg-[#FAF9F6] rounded-lg px-3 py-2 text-xs font-display-en text-[#1F2937]/85 border border-[#1B4332]/10 break-all">
                {deepLinkUrl}
              </div>
              <button
                type="button"
                onClick={handleCopyDeepLink}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332] hover:text-[#9C6B3B] transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#9C6B3B]" aria-hidden="true" />
                )}
                <span>{copiedLink ? copy.copiedLinkBtn : copy.copyLinkBtn}</span>
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={isDownloading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1B4332] text-[#FAF9F6] text-xs sm:text-sm font-bold hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                <span>{isDownloading ? copy.downloadingBtn : copy.downloadPngBtn}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintTag}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4A373] text-[#1B4332] text-xs sm:text-sm font-bold hover:bg-[#DFB78C] transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>{copy.printBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
