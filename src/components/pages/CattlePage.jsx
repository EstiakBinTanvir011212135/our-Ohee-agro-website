import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calculator,
  Check,
  Copy,
  ExternalLink,
  Film,
  MessageCircle,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  Utensils,
  Video,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { formatPrice, formatWeight, formatLocalizedNumber } from '../../utils/formatters';
import {
  buildCattleInquiryMessage,
  buildWhatsAppLink,
  filterCattleList,
} from '../../utils/farmFilters';
import SafeImage from '../common/SafeImage';
import HealthPassportPanel from '../features/HealthPassportPanel';
import QurbaniCalculatorWidget from '../features/QurbaniCalculatorWidget';
import ShareCardModal from '../features/ShareCardModal';
import VideoCallSchedulerModal from '../features/VideoCallSchedulerModal';
import { isWeightHiddenForAnimal, normalizeAnimalTag } from '../../utils/viralContestHelpers';

/**
 * @param {{
 *   deepLinkedTag?: string | null;
 *   onClearDeepLink?: (() => void) | null;
 * }} [props]
 */
export default function CattlePage({ deepLinkedTag = null, onClearDeepLink = null } = {}) {
  const { language, t } = useLanguage();
  const { cattleList, siteConfig, contestConfig, addInquiry } = useStore();

  const [search, setSearch] = useState('');
  const [breed, setBreed] = useState('all');
  const [weightRange, setWeightRange] = useState('all');
  const [budget, setBudget] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedCattle, setSelectedCattle] = useState(null);
  const [modalTab, setModalTab] = useState('overview');
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [videoCallOpen, setVideoCallOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const openCattleModal = (cattle) => {
    setSelectedCattle(cattle);
    setModalTab('overview');
    setShareCardOpen(false);
    setVideoCallOpen(false);
  };

  const closeCattleModal = () => {
    setShareCardOpen(false);
    setVideoCallOpen(false);
    setSelectedCattle(null);
    if (onClearDeepLink) {
      onClearDeepLink();
    }
  };

  useEffect(() => {
    if (!deepLinkedTag) return;
    const normalized = normalizeAnimalTag(deepLinkedTag);
    const match = cattleList.find(
      (item) => normalizeAnimalTag(item.tag || item.rawTag) === normalized
    );
    if (match) {
      openCattleModal(match);
    }
  }, [deepLinkedTag, cattleList]);

  const filteredCattle = useMemo(
    () =>
      filterCattleList(cattleList, {
        search,
        breed,
        weightRange,
        budget,
        availableOnly,
        sortBy,
      }),
    [cattleList, search, breed, weightRange, budget, availableOnly, sortBy]
  );

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        if (shareCardOpen) {
          setShareCardOpen(false);
        } else if (videoCallOpen) {
          setVideoCallOpen(false);
        } else {
          setSelectedCattle(null);
        }
      }
    }
    if (selectedCattle) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedCattle, shareCardOpen, videoCallOpen]);

  const handleReset = () => {
    setSearch('');
    setBreed('all');
    setWeightRange('all');
    setBudget('all');
    setSortBy('default');
    setAvailableOnly(false);
  };

  const logCattleInquiry = (cattle, channel) => {
    const hideWeight = isWeightHiddenForAnimal(cattle.tag, contestConfig);
    addInquiry({
      type: 'cattle',
      customerName: language === 'bn' ? 'সরাসরি ওয়েব ভিজিটর' : 'Direct Website Visitor',
      customerPhone: '—',
      subject: {
        bn: `কোরবানির গরু ${cattle.tag} (${cattle.name.bn}) বুকিং অনুরোধ`,
        en: `Qurbani Cattle ${cattle.tag} (${cattle.name.en}) Booking Request`,
      },
      message: buildCattleInquiryMessage(cattle, language, { hideWeight }),
      channel,
    });
  };

  const handleCopyForFacebook = async (cattle) => {
    const hideWeight = isWeightHiddenForAnimal(cattle.tag, contestConfig);
    const message = buildCattleInquiryMessage(cattle, language, { hideWeight });
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(message);
      }
    } catch {
      // Clipboard may be blocked in restricted contexts; still confirm action cleanly.
    }
    logCattleInquiry(cattle, 'facebook');
    setCopiedId(cattle.id);
    setTimeout(() => setCopiedId(null), 3500);
  };

  const breedTabs = [
    { key: 'all', label: t.cattlePage.filters.breeds.all },
    { key: 'deshi', label: t.cattlePage.filters.breeds.deshi },
    { key: 'sahiwal', label: t.cattlePage.filters.breeds.sahiwal },
    { key: 'friesian', label: t.cattlePage.filters.breeds.friesian },
    { key: 'cross', label: t.cattlePage.filters.breeds.cross },
  ];

  const weightOptions = [
    { key: 'all', label: t.cattlePage.filters.weights.all },
    { key: '200-300', label: t.cattlePage.filters.weights['200-300'] },
    { key: '300-450', label: t.cattlePage.filters.weights['300-450'] },
    { key: '450+', label: t.cattlePage.filters.weights['450+'] },
  ];

  const budgetOptions = [
    { key: 'all', label: t.cattlePage.filters.budgets.all },
    { key: 'under200', label: t.cattlePage.filters.budgets.under200 },
    { key: '200-275', label: t.cattlePage.filters.budgets['200-275'] },
    { key: 'above275', label: t.cattlePage.filters.budgets.above275 },
  ];

  const sortOptions = [
    { key: 'default', label: t.cattlePage.filters.sortOptions.default },
    { key: 'price-asc', label: t.cattlePage.filters.sortOptions.priceAsc },
    { key: 'price-desc', label: t.cattlePage.filters.sortOptions.priceDesc },
    { key: 'weight-desc', label: t.cattlePage.filters.sortOptions.weightDesc },
  ];

  return (
    <main className="min-h-screen bg-[#FAFAFA] pb-24">
      {/* Page Header */}
      <section className="bg-white border-b border-neutral-200/80 py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#143D29] mb-3">
            {t.cattlePage.header.eyebrow}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111827] text-balance mb-4">
            {t.cattlePage.header.title}
          </h1>
          <p className="text-sm sm:text-base text-[#4B5563] max-w-2xl leading-relaxed mb-6 font-normal">
            {t.cattlePage.header.subtitle}
          </p>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-[#4B5563] font-medium">
            {t.cattlePage.guarantees.map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#143D29] shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="bg-white rounded-2xl border border-neutral-200/80 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-5">
          {/* Top Row: Live Search + Sort Dropdown + Available Toggle + Reset */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="cattle-search" className="sr-only">
                {t.cattlePage.filters.searchPlaceholder}
              </label>
              <input
                id="cattle-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.cattlePage.filters.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-neutral-50/80 border border-neutral-200 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#143D29]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-50 border border-neutral-200/80">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#143D29]" aria-hidden="true" />
                <label htmlFor="cattle-sort-select" className="sr-only">
                  {t.cattlePage.filters.sortLabel}
                </label>
                <select
                  id="cattle-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-medium text-[#111827] focus:outline-none cursor-pointer"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#111827] cursor-pointer select-none px-3.5 py-2 rounded-xl bg-neutral-50 border border-neutral-200/80">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="w-4 h-4 accent-[#143D29] rounded"
                />
                <span>{t.cattlePage.filters.availableOnlyLabel}</span>
              </label>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-200 text-xs sm:text-sm font-semibold text-[#111827] hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#6B7280]" aria-hidden="true" />
                <span>{t.cattlePage.filters.resetBtn}</span>
              </button>
            </div>
          </div>

          {/* Filter Groups: Breed, Weight Range, Budget */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-neutral-100">
            {/* Breed Filter */}
            <div className="lg:col-span-6">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-2.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#143D29]" aria-hidden="true" />
                <span>{t.cattlePage.filters.breedLabel}</span>
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-label={t.cattlePage.filters.breedLabel}>
                {breedTabs.map((tab) => {
                  const active = breed === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setBreed(tab.key)}
                      aria-pressed={active}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#143D29] text-white font-semibold shadow-xs'
                          : 'bg-neutral-100 text-[#4B5563] hover:text-[#111827] hover:bg-neutral-200/60'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weight Range Filter */}
            <div className="lg:col-span-3">
              <label htmlFor="cattle-weight-filter" className="block text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-2.5">
                {t.cattlePage.filters.weightLabel}
              </label>
              <select
                id="cattle-weight-filter"
                value={weightRange}
                onChange={(e) => setWeightRange(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-neutral-50 border border-neutral-200/80 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:border-[#143D29]"
              >
                {weightOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Budget Filter */}
            <div className="lg:col-span-3">
              <label htmlFor="cattle-budget-filter" className="block text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-2.5">
                {t.cattlePage.filters.budgetLabel}
              </label>
              <select
                id="cattle-budget-filter"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-neutral-50 border border-neutral-200/80 text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:border-[#143D29]"
              >
                {budgetOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Dynamic Results Counter */}
        <div className="mt-6 mb-5 flex items-center justify-between">
          <p className="text-sm font-medium text-[#6B7280] tabular-nums">
            {t.cattlePage.filters.resultsPrefix}{' '}
            <strong className="text-[#111827] font-semibold">{formatLocalizedNumber(filteredCattle.length, language)}</strong>{' '}
            {t.cattlePage.filters.resultsSuffix}
          </p>
        </div>

        {/* Cattle Grid or Empty State */}
        {filteredCattle.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200/80 p-10 text-center max-w-xl mx-auto my-8 shadow-sm">
            <h2 className="text-lg font-bold text-[#111827] mb-2">
              {t.cattlePage.emptyState.title}
            </h2>
            <p className="text-sm text-[#4B5563] mb-6 leading-relaxed">
              {t.cattlePage.emptyState.desc}
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="px-6 py-2.5 rounded-full bg-[#143D29] hover:bg-[#0B2519] text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm"
            >
              {t.cattlePage.emptyState.resetBtn}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredCattle.map((cattle) => {
              const weightHidden = isWeightHiddenForAnimal(cattle.tag, contestConfig);
              const waUrl = buildWhatsAppLink(
                buildCattleInquiryMessage(cattle, language, { hideWeight: weightHidden }),
                siteConfig.whatsappNumber
              );
              const cattleStatus = cattle.status || (cattle.available ? 'available' : 'booked');
              const statusLabel =
                cattleStatus === 'available'
                  ? t.cattlePage.card.statusAvailable
                  : cattleStatus === 'sold'
                  ? t.cattlePage.card.statusSold
                  : t.cattlePage.card.statusBooked;

              return (
                <article
                  key={cattle.id}
                  className="bg-white rounded-2xl border border-neutral-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                    <SafeImage
                      src={cattle.image}
                      alt={`${cattle.name[language]} (${cattle.tag})`}
                      fallbackTitle={cattle.name[language]}
                      className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
                    />
                    <span
                      className={`absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md shadow-sm ${
                        cattleStatus === 'available'
                          ? 'bg-[#143D29]/95 text-white'
                          : cattleStatus === 'sold'
                          ? 'bg-neutral-900/90 text-white'
                          : 'bg-neutral-700/90 text-white'
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-[#6B7280] mb-2">
                      <span className="font-semibold text-[#143D29] bg-[#143D29]/5 px-2 py-0.5 rounded-md tabular-nums">{cattle.tag}</span>
                      <span aria-hidden="true" className="text-neutral-300">·</span>
                      <span className="font-medium text-[#4B5563]">{cattle.breed[language]}</span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-bold text-[#111827] mb-1.5 leading-snug">
                      {cattle.name[language]}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4B5563] mb-4 line-clamp-2">
                      {cattle.feedNote[language]}
                    </p>

                    <dl className="grid grid-cols-2 gap-2.5 py-4 border-y border-neutral-100 mb-5 text-xs sm:text-sm">
                      <div className="bg-neutral-50 rounded-xl p-2.5 border border-neutral-100/80">
                        <dt className="text-[11px] font-medium text-[#6B7280]">{t.cattlePage.card.weightLabel}</dt>
                        <dd className="font-bold text-[#111827] tabular-nums mt-0.5">
                          {weightHidden ? (
                            <span className="text-[#B4924A] font-bold">
                              {t.viralFeatures.contestHiddenWeightLabel}
                            </span>
                          ) : (
                            formatWeight(cattle.liveWeightKg, language)
                          )}
                        </dd>
                      </div>
                      <div className="bg-neutral-50 rounded-xl p-2.5 border border-neutral-100/80">
                        <dt className="text-[11px] font-medium text-[#6B7280]">{t.cattlePage.card.breedLabel}</dt>
                        <dd className="font-semibold text-[#111827] truncate mt-0.5">
                          {cattle.breed[language]}
                        </dd>
                      </div>
                      <div className="bg-neutral-50 rounded-xl p-2.5 border border-neutral-100/80">
                        <dt className="text-[11px] font-medium text-[#6B7280]">{t.cattlePage.card.teethLabel}</dt>
                        <dd className="font-semibold text-[#111827] mt-0.5">
                          {cattle.teeth[language]}
                        </dd>
                      </div>
                      <div className="bg-neutral-50 rounded-xl p-2.5 border border-neutral-100/80">
                        <dt className="text-[11px] font-medium text-[#6B7280]">{t.cattlePage.card.colorLabel}</dt>
                        <dd className="font-semibold text-[#111827] mt-0.5">
                          {cattle.color[language]}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-auto flex items-end justify-between gap-3 pt-1">
                      <div>
                        <span className="block text-[11px] font-medium text-[#6B7280] uppercase tracking-wider">
                          {t.cattlePage.card.priceLabel}
                        </span>
                        <span className="text-xl sm:text-2xl font-bold text-[#111827] tabular-nums tracking-tight">
                          {formatPrice(cattle.priceBdt, language)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openCattleModal(cattle)}
                          className="px-3.5 py-2 rounded-full border border-neutral-200 text-[#111827] text-xs font-semibold hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {t.cattlePage.card.viewDetailsBtn}
                        </button>

                        {cattleStatus === 'available' ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => logCattleInquiry(cattle, 'whatsapp')}
                            className="px-4 py-2 rounded-full bg-[#143D29] hover:bg-[#0B2519] text-white text-xs font-semibold shadow-sm transition-all whitespace-nowrap shrink-0"
                          >
                            {t.cattlePage.card.quickBookBtn}
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="px-4 py-2 rounded-full bg-neutral-100 text-neutral-400 text-xs font-semibold cursor-not-allowed whitespace-nowrap shrink-0"
                          >
                            {cattleStatus === 'sold'
                              ? t.cattlePage.card.soldBtn
                              : t.cattlePage.card.bookedBtn}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* View Full Details Modal */}
      {selectedCattle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={closeCattleModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cattle-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-neutral-200/80 max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-neutral-100 px-6 py-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold text-[#143D29] bg-[#143D29]/5 px-2 py-0.5 rounded-md tabular-nums">
                      {t.cattlePage.detailModal.tagPrefix}: {selectedCattle.tag}
                    </p>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#143D29] border border-emerald-100 text-[11px] font-semibold">
                      <ShieldCheck className="w-3 h-3 shrink-0 text-[#143D29]" aria-hidden="true" />
                      <span>{t.viralFeatures.healthPassport.badgeSeal}</span>
                    </span>
                  </div>
                  <h2 id="cattle-modal-title" className="text-xl font-bold text-[#111827] truncate mt-1">
                    {selectedCattle.name[language]}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeCattleModal}
                  aria-label={t.cattlePage.detailModal.closeBtn}
                  className="w-9 h-9 rounded-full border border-neutral-200 flex items-center justify-center text-[#111827] hover:bg-neutral-100 cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Segmented Modal Navigation Tabs */}
              <div
                role="tablist"
                aria-label={selectedCattle.name[language]}
                className="flex flex-wrap gap-2"
              >
                {[
                  { key: 'overview', label: t.viralFeatures.modalTabs.overview, icon: null },
                  {
                    key: 'passport',
                    label: t.viralFeatures.modalTabs.passport,
                    icon: ShieldCheck,
                  },
                  {
                    key: 'calculator',
                    label: t.viralFeatures.modalTabs.calculator,
                    icon: Calculator,
                  },
                ].map((tabItem) => {
                  const active = modalTab === tabItem.key;
                  const TabIcon = tabItem.icon;
                  return (
                    <button
                      key={tabItem.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setModalTab(tabItem.key)}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#143D29] text-white shadow-sm'
                          : 'bg-neutral-100 text-[#4B5563] hover:bg-neutral-200/70 hover:text-[#111827]'
                      }`}
                    >
                      {TabIcon && <TabIcon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-[#6B7280]'}`} aria-hidden="true" />}
                      <span>{tabItem.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5">
              {modalTab === 'overview' && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                    <div className="md:col-span-5 aspect-[4/3] w-full rounded-xl overflow-hidden bg-white border border-[#1B4332]/10">
                      <SafeImage
                        src={selectedCattle.image}
                        alt={selectedCattle.name[language]}
                        fallbackTitle={selectedCattle.name[language]}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>

                    <div className="md:col-span-7 flex flex-col justify-between space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-[#1B4332]">
                        {t.cattlePage.detailModal.specsTitle}
                      </h3>
                      <dl className="grid grid-cols-2 gap-2.5 bg-white p-3.5 rounded-xl border border-[#1B4332]/10 text-sm">
                        <div>
                          <dt className="text-xs text-[#1F2937]/60">{t.cattlePage.card.breedLabel}</dt>
                          <dd className="font-semibold text-[#1F2937]">{selectedCattle.breed[language]}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#1F2937]/60">{t.cattlePage.card.weightLabel}</dt>
                          <dd className="font-bold text-[#1B4332] tabular-nums">
                            {isWeightHiddenForAnimal(selectedCattle.tag, contestConfig) ? (
                              <span className="text-[#9C6B3B] font-bold">
                                {t.viralFeatures.contestHiddenWeightLabel}
                              </span>
                            ) : (
                              formatWeight(selectedCattle.liveWeightKg, language)
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#1F2937]/60">{t.cattlePage.card.teethLabel}</dt>
                          <dd className="font-semibold text-[#1F2937]">{selectedCattle.teeth[language]}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#1F2937]/60">{t.cattlePage.card.colorLabel}</dt>
                          <dd className="font-semibold text-[#1F2937]">{selectedCattle.color[language]}</dd>
                        </div>
                        <div className="col-span-2 pt-2 border-t border-[#1B4332]/10 flex items-center justify-between">
                          <dt className="text-xs text-[#1F2937]/60">{t.cattlePage.card.priceLabel}</dt>
                          <dd className="text-lg sm:text-xl font-bold text-[#1B4332] tabular-nums">
                            {formatPrice(selectedCattle.priceBdt, language)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  {/* Interactive Viral & High-Trust Quick Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setVideoCallOpen(true)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#1B4332]/25 text-[#1B4332] text-xs sm:text-sm font-bold hover:bg-[#1B4332] hover:text-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <Video className="w-4 h-4 text-[#9C6B3B]" aria-hidden="true" />
                      <span>{t.viralFeatures.videoCall.triggerBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShareCardOpen(true)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4A373]/22 border border-[#D4A373]/55 text-[#1B4332] text-xs sm:text-sm font-bold hover:bg-[#D4A373]/35 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                      <span>{t.viralFeatures.shareCard.triggerBtn}</span>
                    </button>
                  </div>

                  {/* Feeding History & Vaccination Status */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="bg-white rounded-xl border border-[#1B4332]/12 p-3.5">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1B4332] mb-1">
                        <Utensils className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                        <span>{t.cattlePage.detailModal.feedingTitle}</span>
                      </div>
                      <p className="text-xs text-[#1F2937]/75 leading-relaxed">
                        {selectedCattle.feedingHistory[language]}
                      </p>
                    </div>

                    <div className="bg-white rounded-xl border border-[#1B4332]/12 p-3.5">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1B4332] mb-1">
                        <Stethoscope className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                        <span>{t.cattlePage.detailModal.vaccinationTitle}</span>
                      </div>
                      <p className="text-xs text-[#1F2937]/75 leading-relaxed">
                        {selectedCattle.vaccinationStatus[language]}
                      </p>
                    </div>
                  </div>

                  {/* Farm Video Preview Card */}
                  <div className="bg-white rounded-xl border border-[#1B4332]/12 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#1B4332] text-[#D4A373] flex items-center justify-center shrink-0">
                        <Film className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold text-[#1B4332]">
                          {t.cattlePage.detailModal.videoTitle}
                        </h3>
                        <p className="text-xs text-[#1F2937]/70">
                          {t.cattlePage.detailModal.videoSubtitle} ·{' '}
                          <span className="font-medium text-[#9C6B3B] tabular-nums">
                            {t.cattlePage.detailModal.videoDurationLabel}
                          </span>
                        </p>
                      </div>
                    </div>

                    <a
                      href={siteConfig.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1B4332]/25 text-[#1B4332] text-xs font-semibold hover:bg-[#1B4332] hover:text-[#FAF9F6] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{t.cattlePage.detailModal.videoCta}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>

                  {/* Book Now via Facebook / WhatsApp with Pre-filled Tag ID */}
                  <div className="bg-[#1B4332] text-[#FAF9F6] rounded-xl p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-2.5">
                      <h3 className="text-sm sm:text-base font-bold">
                        {t.cattlePage.detailModal.bookingSectionTitle}
                      </h3>
                      {selectedCattle.available && (
                        <p className="text-xs text-[#FAF9F6]/75">
                          {t.cattlePage.detailModal.bookingNote}
                        </p>
                      )}
                    </div>

                    {selectedCattle.available ? (
                      <>
                        <div className="bg-[#143326] rounded-lg px-3 py-2 text-xs text-[#FAF9F6]/90 mb-3 border border-[#FAF9F6]/12">
                          {buildCattleInquiryMessage(selectedCattle, language, {
                            hideWeight: isWeightHiddenForAnimal(selectedCattle.tag, contestConfig),
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={buildWhatsAppLink(
                              buildCattleInquiryMessage(selectedCattle, language, {
                                hideWeight: isWeightHiddenForAnimal(
                                  selectedCattle.tag,
                                  contestConfig
                                ),
                              }),
                              siteConfig.whatsappNumber
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => logCattleInquiry(selectedCattle, 'whatsapp')}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4A373] text-[#1B4332] text-xs sm:text-sm font-bold hover:bg-[#DFB78C] transition-colors whitespace-nowrap shrink-0"
                          >
                            <MessageCircle className="w-4 h-4" aria-hidden="true" />
                            <span>{t.cattlePage.detailModal.bookWhatsappBtn}</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleCopyForFacebook(selectedCattle)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FAF9F6]/12 border border-[#FAF9F6]/25 text-[#FAF9F6] text-xs sm:text-sm font-semibold hover:bg-[#FAF9F6]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {copiedId === selectedCattle.id ? (
                              <Check className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                            ) : (
                              <Copy className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                            )}
                            <span>{t.cattlePage.detailModal.bookMessengerBtn}</span>
                          </button>

                          {copiedId === selectedCattle.id && (
                            <div className="w-full mt-1 flex flex-wrap items-center gap-3 text-xs text-[#D4A373]">
                              <span>{t.cattlePage.detailModal.copiedNotice}</span>
                              <a
                                href={siteConfig.facebookUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline font-bold inline-flex items-center gap-1"
                              >
                                <span>{t.cattlePage.detailModal.openFacebookLink}</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-[#FAF9F6]/85 mt-1">
                        {t.cattlePage.detailModal.bookedNotice}
                      </p>
                    )}
                  </div>
                </>
              )}

              {modalTab === 'passport' && (
                <HealthPassportPanel animal={selectedCattle} isCattle={true} />
              )}

              {modalTab === 'calculator' && (
                <QurbaniCalculatorWidget
                  initialWeightKg={selectedCattle.liveWeightKg}
                  initialPriceBDT={selectedCattle.priceBdt}
                  initialAnimalType="cattle"
                  animalTag={selectedCattle.tag}
                  animalName={selectedCattle.name[language]}
                  weightHidden={isWeightHiddenForAnimal(selectedCattle.tag, contestConfig)}
                  compact={true}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {selectedCattle && shareCardOpen && (
        <ShareCardModal
          animal={selectedCattle}
          weightHidden={isWeightHiddenForAnimal(selectedCattle.tag, contestConfig)}
          onClose={() => setShareCardOpen(false)}
        />
      )}

      {selectedCattle && videoCallOpen && (
        <VideoCallSchedulerModal
          animal={selectedCattle}
          animalType="cattle"
          onClose={() => setVideoCallOpen(false)}
        />
      )}
    </main>
  );
}
