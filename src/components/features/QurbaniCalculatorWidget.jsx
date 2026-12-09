import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Check, Copy, MessageCircle, Scale, Users } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { formatLocalizedNumber, formatPrice, formatWeight, toBanglaDigits } from '../../utils/formatters';
import {
  ANIMAL_YIELD_PRESETS,
  buildQurbaniBreakdownMessage,
  calculateQurbaniBreakdown,
  formatDecimalKg,
} from '../../utils/qurbaniCalculator';
import { buildWhatsAppLink } from '../../utils/farmFilters';
import { isWeightHiddenForAnimal } from '../../utils/viralContestHelpers';

export default function QurbaniCalculatorWidget({
  initialWeightKg = 355,
  initialPriceBDT = 205000,
  initialAnimalType = 'cattle',
  animalTag = '',
  animalName = '',
  compact = false,
  showCatalogPicker = false,
  weightHidden = false,
}) {
  const { language, t } = useLanguage();
  const { cattleList, otherLivestock, siteConfig, contestConfig } = useStore();
  const copy = t.qurbaniCalculator;

  const initialPreset = ANIMAL_YIELD_PRESETS[initialAnimalType] || ANIMAL_YIELD_PRESETS.cattle;

  const [selectedCatalogId, setSelectedCatalogId] = useState('custom');
  const [animalType, setAnimalType] = useState(initialPreset.key);
  const [liveWeightKg, setLiveWeightKg] = useState(
    String(weightHidden ? 400 : initialWeightKg || 355)
  );
  const [totalPriceBDT, setTotalPriceBDT] = useState(String(initialPriceBDT || 205000));
  const [yieldPercent, setYieldPercent] = useState(initialPreset.defaultYieldPercent);
  const [shares, setShares] = useState(initialPreset.defaultShares);
  const [activeTag, setActiveTag] = useState(animalTag);
  const [activeName, setActiveName] = useState(animalName);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const preset = ANIMAL_YIELD_PRESETS[initialAnimalType] || ANIMAL_YIELD_PRESETS.cattle;
    setAnimalType(preset.key);
    setLiveWeightKg(String(weightHidden ? 400 : initialWeightKg || 355));
    setTotalPriceBDT(String(initialPriceBDT || 205000));
    setYieldPercent(preset.defaultYieldPercent);
    setShares(preset.defaultShares);
    setActiveTag(animalTag);
    setActiveName(animalName);
  }, [initialWeightKg, initialPriceBDT, initialAnimalType, animalTag, animalName, weightHidden]);

  const catalogOptions = useMemo(() => {
    if (!showCatalogPicker) return [];
    const cattleOpts = cattleList.map((c) => ({
      value: `cattle:${c.id}`,
      tag: c.tag,
      name: c.name?.[language] || c.name?.en,
      weight: c.liveWeightKg,
      hidden: isWeightHiddenForAnimal(c.tag, contestConfig),
      price: c.priceBdt,
      type: 'cattle',
    }));
    const otherOpts = otherLivestock.map((o) => ({
      value: `livestock:${o.id}`,
      tag: o.tagId,
      name: o.name?.[language] || o.name_en,
      weight: o.liveWeightKg,
      hidden: isWeightHiddenForAnimal(o.tagId, contestConfig),
      price: Number(o.priceBDT ?? o.priceBdt) || 0,
      type: o.category || 'goat',
    }));
    return [...cattleOpts, ...otherOpts];
  }, [showCatalogPicker, cattleList, otherLivestock, language, contestConfig]);

  const handleCatalogPick = (val) => {
    setSelectedCatalogId(val);
    if (val === 'custom') {
      setActiveTag('');
      setActiveName('');
      return;
    }
    const found = catalogOptions.find((item) => item.value === val);
    if (!found) return;
    const preset = ANIMAL_YIELD_PRESETS[found.type] || ANIMAL_YIELD_PRESETS.cattle;
    setAnimalType(preset.key);
    setLiveWeightKg(String(found.hidden ? 400 : found.weight));
    setTotalPriceBDT(String(found.price));
    setYieldPercent(preset.defaultYieldPercent);
    setShares(preset.defaultShares);
    setActiveTag(found.tag);
    setActiveName(found.name);
  };

  const handleAnimalTypeChange = (nextType) => {
    const preset = ANIMAL_YIELD_PRESETS[nextType] || ANIMAL_YIELD_PRESETS.cattle;
    setAnimalType(preset.key);
    setYieldPercent(preset.defaultYieldPercent);
    setShares(preset.defaultShares);
  };

  const breakdown = useMemo(
    () =>
      calculateQurbaniBreakdown({
        liveWeightKg: Number(liveWeightKg) || 0,
        totalPriceBDT: Number(totalPriceBDT) || 0,
        animalType,
        yieldPercent,
        shares,
      }),
    [liveWeightKg, totalPriceBDT, animalType, yieldPercent, shares]
  );

  const shareMessage = useMemo(
    () =>
      buildQurbaniBreakdownMessage({
        animalTag: activeTag,
        animalName: activeName,
        breakdown,
        language,
      }),
    [activeTag, activeName, breakdown, language]
  );

  const handleCopyBreakdown = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareMessage);
      }
    } catch {
      // Fallback gracefully if clipboard is restricted.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const animalTypes = Object.values(ANIMAL_YIELD_PRESETS);
  const selectedIsMasked =
    weightHidden ||
    (selectedCatalogId !== 'custom' &&
      Boolean(catalogOptions.find((item) => item.value === selectedCatalogId)?.hidden));

  return (
    <div className={compact ? 'space-y-4' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
      {/* Left Input Controls */}
      <div
        className={`${
          compact ? '' : 'lg:col-span-6'
        } bg-white rounded-3xl border border-neutral-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] ${compact ? 'p-4' : 'p-6 sm:p-7'} space-y-5`}
      >
        {selectedIsMasked && (
          <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-4 py-2.5 text-xs font-semibold text-amber-900">
            {t.viralFeatures.contestCalculatorMaskedNotice}
          </div>
        )}

        {showCatalogPicker && (
          <div>
            <label
              htmlFor="calc-catalog-picker"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              {copy.catalogSelectLabel}
            </label>
            <select
              id="calc-catalog-picker"
              value={selectedCatalogId}
              onChange={(e) => handleCatalogPick(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:border-[#143D29] focus:bg-white transition-all"
            >
              <option value="custom">{copy.catalogCustomOption}</option>
              {catalogOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.tag} — {opt.name} (
                  {opt.hidden ? t.viralFeatures.contestHiddenWeightLabel : formatWeight(opt.weight, language)} ·{' '}
                  {formatPrice(opt.price, language)})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Animal Type Buttons */}
        <div>
          <span className="block text-xs font-semibold text-[#111827] mb-2">
            {copy.animalTypeLabel}
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-label={copy.animalTypeLabel}>
            {animalTypes.map((preset) => {
              const active = animalType === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => handleAnimalTypeChange(preset.key)}
                  aria-pressed={active}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#143D29] text-white shadow-sm'
                      : 'bg-neutral-100 text-[#4B5563] hover:bg-neutral-200/70 hover:text-[#111827]'
                  }`}
                >
                  {preset[language]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Weight & Price Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="calc-live-weight"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              {copy.liveWeightLabel}
            </label>
            <input
              id="calc-live-weight"
              type="number"
              min="1"
              step="1"
              value={liveWeightKg}
              onChange={(e) => setLiveWeightKg(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm font-bold text-[#111827] tabular-nums focus:outline-none focus:border-[#143D29] focus:bg-white transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="calc-total-price"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              {copy.totalPriceLabel}
            </label>
            <input
              id="calc-total-price"
              type="number"
              min="0"
              step="500"
              value={totalPriceBDT}
              onChange={(e) => setTotalPriceBDT(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm font-bold text-[#111827] tabular-nums focus:outline-none focus:border-[#143D29] focus:bg-white transition-all"
            />
          </div>
        </div>

        {/* Meat Yield Slider (55% - 60%) */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="calc-yield-range" className="text-xs font-semibold text-[#111827]">
              {copy.yieldRateLabel}
            </label>
            <span className="text-sm font-bold text-[#143D29] tabular-nums">
              {language === 'bn' ? `${toBanglaDigits(yieldPercent)}%` : `${yieldPercent}%`}
            </span>
          </div>
          <input
            id="calc-yield-range"
            type="range"
            min="55"
            max="60"
            step="0.5"
            value={yieldPercent}
            onChange={(e) => setYieldPercent(Number(e.target.value))}
            className="w-full accent-[#143D29] cursor-pointer"
          />
          <div className="flex items-center justify-between text-[11px] text-[#6B7280] tabular-nums mt-1">
            <span>{language === 'bn' ? '৫৫%' : '55%'}</span>
            <span>{language === 'bn' ? '৫৭.৫%' : '57.5%'}</span>
            <span>{language === 'bn' ? '৬০%' : '60%'}</span>
          </div>
          <p className="text-[11px] text-[#6B7280] mt-1.5 leading-relaxed">{copy.yieldHint}</p>
        </div>

        {/* 1 to 7 Shares Selector */}
        <div>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] mb-2">
            <Users className="w-3.5 h-3.5 text-[#143D29]" aria-hidden="true" />
            <span>{copy.sharesLabel}</span>
          </span>
          <div className="grid grid-cols-7 gap-1.5" role="group" aria-label={copy.sharesLabel}>
            {[1, 2, 3, 4, 5, 6, 7].map((count) => {
              const active = shares === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => setShares(count)}
                  aria-pressed={active}
                  className={`py-2 rounded-xl text-xs sm:text-sm font-bold tabular-nums transition-all cursor-pointer ${
                    active
                      ? 'bg-[#143D29] text-white shadow-sm'
                      : 'bg-neutral-100 text-[#111827] hover:bg-neutral-200/70'
                  }`}
                >
                  {formatLocalizedNumber(count, language)}
                </button>
              );
            })}
          </div>
          {!breakdown.supportsSevenShares && (
            <p className="text-[11px] text-amber-800 mt-2 leading-relaxed">
              {copy.shareSingleNote}
            </p>
          )}
        </div>
      </div>

      {/* Right Live Breakdown Card */}
      <div
        className={`${
          compact ? '' : 'lg:col-span-6'
        } bg-[#1B4332] text-[#FAF9F6] rounded-2xl ${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-4`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#FAF9F6]/12 pb-3.5">
          <div>
            <p className="text-xs font-semibold text-[#D4A373] flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.summaryTitle}</span>
            </p>
            <p className="text-xs text-[#FAF9F6]/75 mt-1">{copy.estimatedMeatLabel}</p>
            <p
              data-testid="calc-total-meat"
              className="text-3xl sm:text-4xl font-bold text-[#FAF9F6] tabular-nums mt-0.5"
            >
              {formatDecimalKg(breakdown.totalMeatKg, language)}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[11px] text-[#D4A373] block">
              {activeTag || copy.animalTypeLabel}
            </span>
            <span className="text-sm font-bold text-[#FAF9F6] tabular-nums">
              {formatWeight(breakdown.liveWeightKg, language)}
            </span>
          </div>
        </div>

        {/* Islamic 3-Way Distribution */}
        <div className="space-y-2.5">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[#D4A373]">{copy.threeWayTitle}</h3>
            <p className="text-[11px] text-[#FAF9F6]/70">{copy.threeWaySubtitle}</p>
          </div>

          <div className="h-2 rounded-full overflow-hidden flex bg-[#143326]" aria-hidden="true">
            <div className="w-1/3 bg-[#D4A373]" />
            <div className="w-1/3 bg-[#FAF9F6]/85" />
            <div className="w-1/3 bg-[#84A98C]" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#143326] border border-[#FAF9F6]/10 p-3">
              <span className="text-[11px] text-[#D4A373] block leading-snug">
                {copy.splitFamily}
              </span>
              <span className="text-sm sm:text-base font-bold text-[#FAF9F6] tabular-nums mt-1 block">
                {formatDecimalKg(breakdown.familyShareKg, language)}
              </span>
            </div>
            <div className="rounded-xl bg-[#143326] border border-[#FAF9F6]/10 p-3">
              <span className="text-[11px] text-[#FAF9F6]/80 block leading-snug">
                {copy.splitRelatives}
              </span>
              <span className="text-sm sm:text-base font-bold text-[#FAF9F6] tabular-nums mt-1 block">
                {formatDecimalKg(breakdown.relativesShareKg, language)}
              </span>
            </div>
            <div className="rounded-xl bg-[#143326] border border-[#FAF9F6]/10 p-3">
              <span className="text-[11px] text-[#84A98C] block leading-snug">
                {copy.splitNeedy}
              </span>
              <span className="text-sm sm:text-base font-bold text-[#FAF9F6] tabular-nums mt-1 block">
                {formatDecimalKg(breakdown.needyShareKg, language)}
              </span>
            </div>
          </div>
        </div>

        {/* Per-Share Split Box */}
        <div className="rounded-xl bg-[#143326] border border-[#D4A373]/30 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-bold text-[#D4A373] flex items-center gap-1.5">
              <Scale className="w-4 h-4" aria-hidden="true" />
              <span>{copy.shareBreakdownTitle}</span>
            </h3>
            <span className="text-xs font-bold text-[#FAF9F6] tabular-nums">
              {formatLocalizedNumber(breakdown.shares, language)}{' '}
              {language === 'bn' ? 'ভাগা' : breakdown.shares === 1 ? 'Share' : 'Shares'}
            </span>
          </div>

          <dl className="grid grid-cols-3 gap-2 pt-1 text-xs">
            <div>
              <dt className="text-[#FAF9F6]/70">{copy.costPerShareLabel}</dt>
              <dd
                data-testid="calc-cost-per-share"
                className="text-base sm:text-lg font-bold text-[#D4A373] tabular-nums mt-0.5"
              >
                {formatPrice(breakdown.pricePerShareBDT, language)}
              </dd>
            </div>
            <div>
              <dt className="text-[#FAF9F6]/70">{copy.meatPerShareLabel}</dt>
              <dd
                data-testid="calc-meat-per-share"
                className="text-base sm:text-lg font-bold text-[#FAF9F6] tabular-nums mt-0.5"
              >
                {formatDecimalKg(breakdown.meatPerShareKg, language)}
              </dd>
            </div>
            <div>
              <dt className="text-[#FAF9F6]/70">{copy.perShareFamilyLabel}</dt>
              <dd className="text-base sm:text-lg font-bold text-[#FAF9F6] tabular-nums mt-0.5">
                {formatDecimalKg(breakdown.shareFamilyKg, language)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Share & Copy Actions */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <a
            href={buildWhatsAppLink(shareMessage, siteConfig.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4A373] text-[#1B4332] text-xs sm:text-sm font-bold hover:bg-[#DFB78C] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>{copy.shareWhatsappBtn}</span>
          </a>

          <button
            type="button"
            onClick={handleCopyBreakdown}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FAF9F6]/12 border border-[#FAF9F6]/25 text-[#FAF9F6] text-xs sm:text-sm font-semibold hover:bg-[#FAF9F6]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
            )}
            <span>{copied ? copy.copiedBtn : copy.copyBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
