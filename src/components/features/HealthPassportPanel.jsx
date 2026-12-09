import React from 'react';
import { CheckCircle2, ShieldCheck, Stethoscope, Utensils } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export default function HealthPassportPanel({ animal, isCattle = true }) {
  const { language, t } = useLanguage();
  const passport = t.viralFeatures.healthPassport;
  const tagText = animal?.tag || animal?.tagId || '#OA-101';
  const rawTagClean = String(tagText).replace(/^#/, '');

  const animalSpecificNote = isCattle
    ? `${animal?.feedingHistory?.[language] || ''} ${animal?.vaccinationStatus?.[language] || ''}`.trim()
    : animal?.healthNote?.[language] || animal?.[`healthNote_${language}`] || '';

  return (
    <div className="space-y-3.5">
      {/* Top Verified Seal Banner */}
      <div className="bg-[#1B4332] text-[#FAF9F6] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#D4A373] text-[#1B4332] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#D4A373]">{passport.badgeSeal}</p>
            <h3 className="text-sm sm:text-base font-bold text-[#FAF9F6] mt-0.5">
              {passport.certifiedTitle}
            </h3>
            <p className="text-xs text-[#FAF9F6]/75 mt-0.5">{passport.certifiedSubtitle}</p>
          </div>
        </div>

        <div className="sm:text-right shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-[#FAF9F6]/12">
          <span className="text-[11px] text-[#D4A373] block">{passport.lastCheckLabel}</span>
          <span className="text-xs font-semibold text-[#FAF9F6] block mt-0.5">
            {passport.lastCheckValue}
          </span>
          <span className="text-[11px] font-display-en text-[#FAF9F6]/65 tabular-nums">
            {`OA-VET-${rawTagClean}`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Natural Diet Breakdown */}
        <div className="bg-white rounded-xl border border-[#1B4332]/12 p-4 space-y-3">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-[#1B4332] flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
              <span>{passport.dietTitle}</span>
            </h4>
            <p className="text-[11px] text-[#1F2937]/65 mt-1">{passport.dietSubtitle}</p>
          </div>

          <div className="space-y-2.5">
            {passport.dietItems.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1B4332]">{item.name}</span>
                  <span className="font-bold text-[#9C6B3B] tabular-nums shrink-0">
                    {item.share}
                  </span>
                </div>
                <p className="text-[11px] text-[#1F2937]/65 leading-snug">{item.note}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Vaccination & Vet Check Status */}
        <div className="bg-white rounded-xl border border-[#1B4332]/12 p-4 space-y-3">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-[#1B4332] flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
              <span>{passport.vetTitle}</span>
            </h4>
            <p className="text-[11px] text-[#1F2937]/65 mt-1">{passport.vetSubtitle}</p>
          </div>

          <ul className="space-y-2">
            {passport.checks.map((chk, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/10 px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-[#1F2937]">
                  <CheckCircle2 className="w-4 h-4 text-[#1B4332] shrink-0" aria-hidden="true" />
                  <span>{chk.label}</span>
                </span>
                <span className="font-bold text-[#1B4332] shrink-0">{chk.status}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {animalSpecificNote && (
        <div className="bg-white rounded-xl border border-[#1B4332]/12 p-3.5">
          <p className="text-xs font-bold text-[#1B4332] mb-1">{passport.farmNoteLabel}</p>
          <p className="text-xs text-[#1F2937]/75 leading-relaxed">{animalSpecificNote}</p>
        </div>
      )}
    </div>
  );
}
