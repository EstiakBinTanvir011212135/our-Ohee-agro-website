import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Clock,
  ExternalLink,
  Leaf,
  MessageCircle,
  Quote,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { formatLocalizedNumber } from '../../utils/formatters';
import {
  findAnimalByTag,
  getCountdownParts,
  isWeightHiddenForAnimal,
} from '../../utils/viralContestHelpers';
import SafeImage from '../common/SafeImage';
import WeightContestModal from '../features/WeightContestModal';

const CATTLE_SHOWCASE_IMAGE = '/assets/aistudio/Gemini_Generated_Image_se1v77se1v77se1v__1__66aba22f.jpeg';
const LIVESTOCK_SHOWCASE_IMAGE = '/src/assets/images/livestock_dumba_1796674692271.jpg';

/**
 * @param {{
 *   onNavigate: (pageId: 'home' | 'cattle' | 'livestock' | 'calculator' | 'about' | 'admin') => void;
 *   onOpenAnimalDeepLink?: ((tag: string) => void) | null;
 * }} props
 */
export default function HomePage({ onNavigate, onOpenAnimalDeepLink = null }) {
  const { language, t } = useLanguage();
  const { cattleList, otherLivestock, siteConfig, contestConfig, contestEntries } = useStore();

  const [contestModalOpen, setContestModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!contestConfig?.isActive) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [contestConfig?.isActive]);

  const trustIcons = [Leaf, ShieldCheck, Scale, Truck];
  const availableCattleCount = cattleList.filter((item) => item.available).length;
  const availableLivestockCount = otherLivestock.filter(
    (item) => String(item.status).toLowerCase() === 'available'
  ).length;
  const showcaseCopy = t.home.collectionsShowcase;

  const contestMatch = contestConfig?.isActive
    ? findAnimalByTag(contestConfig.featuredAnimalTag, cattleList, otherLivestock)
    : null;
  const contestAnimal = contestMatch?.animal || null;
  const contestBannerCopy = t.viralFeatures.contestBanner;
  const countdown = getCountdownParts(contestConfig?.deadline || '', nowMs);
  const contestTagText =
    contestAnimal?.tag || contestAnimal?.tagId || contestConfig?.featuredAnimalTag || '#OA-L207';
  const contestAnimalName =
    contestAnimal?.name?.[language] ||
    contestAnimal?.[`name_${language}`] ||
    contestAnimal?.name_en ||
    contestTagText;
  const contestAnimalBreed =
    contestAnimal?.breed?.[language] ||
    contestAnimal?.[`breed_${language}`] ||
    contestAnimal?.breed_en ||
    '';
  const contestPrizeText =
    contestConfig?.prizeTitle?.[language] || contestConfig?.prizeTitle?.en || '';
  const weightIsHidden = isWeightHiddenForAnimal(contestTagText, contestConfig);

  return (
    <main className="w-full overflow-x-hidden bg-[#FAFAFA]">
      {/* 1. Hero Section */}
      <section className="relative w-full text-white">
        <div className="relative min-h-[82vh] lg:min-h-[88vh] flex items-center">
          <div className="absolute inset-0">
            <SafeImage
              src="/assets/aistudio/Gemini_Generated_Image_t5f0pnt5f0pnt5f0_0715fa42.jpeg"
              alt={siteConfig.heroTitle?.[language] || t.home.hero.title}
              fallbackTitle={t.meta.brandName}
              className="w-full h-full object-cover object-center"
            />
            {/* Editorial dark gradient overlay for crisp typography & clear cowshed visibility */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/55 to-black/80 md:bg-gradient-to-r md:from-black/75 md:via-black/45 md:to-black/15"
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-[#B4924A] mb-4">
                {t.home.hero.eyebrow}
              </p>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.14] tracking-tight text-white text-balance mb-6">
                {siteConfig.heroTitle?.[language] || t.home.hero.title}
              </h1>

              <p className="text-base sm:text-lg text-neutral-200 leading-relaxed max-w-xl mb-10 font-normal">
                {siteConfig.heroSubtitle?.[language] || t.home.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('cattle')}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#143D29] hover:bg-[#0E2E1E] text-white font-semibold text-base lg:text-lg whitespace-nowrap shrink-0 active:scale-[0.98] transition-all duration-150 cursor-pointer shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{t.home.hero.primaryCta}</span>
                  <ArrowRight className="w-4 h-4 text-[#B4924A]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('livestock')}
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white/10 backdrop-blur-md border border-white/70 hover:bg-white/20 text-white font-semibold text-base lg:text-lg whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{t.home.hero.secondaryCta}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Minimalist Alabaster Metrics Strip */}
        <div className="border-y border-neutral-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {t.home.stats.map((stat, idx) => (
              <div key={idx} className="flex flex-col">
                <span className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#111827] tabular-nums">
                  {stat.value}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#6B7280] mt-1.5">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Viral "Guess the Weight & Win" Contest Banner */}
      {contestConfig?.isActive && contestAnimal && (
        <section aria-label={contestBannerCopy.title} className="py-12 lg:py-16 bg-[#FAFAFA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div
              data-testid="home-contest-banner"
              className="rounded-2xl bg-white text-[#111827] border border-neutral-200/80 p-8 sm:p-10 lg:p-12 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                {/* Featured Animal Visual Card */}
                <div className="lg:col-span-5">
                  <div className="relative rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 aspect-[4/3]">
                    <SafeImage
                      src={contestAnimal.image}
                      alt={contestAnimalName}
                      fallbackTitle={contestAnimalName}
                      className="w-full h-full object-cover object-center"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20"
                    />
                    <div className="absolute top-3.5 left-3.5 px-3.5 py-1 rounded-full bg-[#143D29] text-white text-xs font-semibold font-display-en tabular-nums shadow-xs">
                      {contestTagText}
                    </div>
                    <div className="absolute bottom-3.5 left-3.5 right-3.5 bg-white/95 backdrop-blur-md border border-neutral-200/80 rounded-xl px-4 py-2.5 flex items-center justify-between gap-2 shadow-xs">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111827] truncate">
                          {contestAnimalName}
                        </p>
                        <p className="text-[11px] font-medium text-[#6B7280] truncate">{contestAnimalBreed}</p>
                      </div>
                      <span className="text-xs font-bold text-[#143D29] bg-emerald-50 border border-emerald-200/70 rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0">
                        {weightIsHidden
                          ? contestBannerCopy.title.split(' ')[0] === 'Guess'
                            ? '??? KG'
                            : '??? কেজি'
                          : `${formatLocalizedNumber(contestAnimal.liveWeightKg, language)} ${t.meta.kg}`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Contest Details, Countdown & CTA */}
                <div className="lg:col-span-7 space-y-6">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#143D29] mb-2">
                      <Award className="w-4 h-4 text-[#B4924A] shrink-0" aria-hidden="true" />
                      <span>{contestBannerCopy.eyebrow}</span>
                    </p>
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#111827] text-balance">
                      {contestBannerCopy.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed mt-2.5 max-w-2xl font-normal">
                      {contestBannerCopy.subtitle}
                    </p>
                  </div>

                  {/* Grand Prize & Countdown Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-neutral-50 border border-neutral-200/80 p-5 flex flex-col justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D29]">
                        <Sparkles className="w-3.5 h-3.5 text-[#B4924A] shrink-0" aria-hidden="true" />
                        <span>{contestBannerCopy.prizeLabel}</span>
                      </span>
                      <p className="text-sm sm:text-base font-bold text-[#111827] mt-2 leading-snug">
                        {contestPrizeText}
                      </p>
                    </div>

                    <div className="rounded-xl bg-neutral-50 border border-neutral-200/80 p-5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D29] mb-2">
                        <Clock className="w-3.5 h-3.5 text-[#B4924A] shrink-0" aria-hidden="true" />
                        <span>{contestBannerCopy.countdownLabel}</span>
                      </span>
                      {countdown.expired ? (
                        <p className="text-xs font-semibold text-[#6B7280]">
                          {contestBannerCopy.endedLabel}
                        </p>
                      ) : (
                        <div className="grid grid-cols-4 gap-2 text-center mt-1">
                          {[
                            { val: countdown.days, label: contestBannerCopy.days },
                            { val: countdown.hours, label: contestBannerCopy.hours },
                            { val: countdown.minutes, label: contestBannerCopy.minutes },
                            { val: countdown.seconds, label: contestBannerCopy.seconds },
                          ].map((seg, i) => (
                            <div
                              key={i}
                              className="rounded-lg bg-white border border-neutral-200/80 py-2 px-1"
                            >
                              <span className="text-base sm:text-lg font-bold text-[#111827] tabular-nums block leading-none">
                                {formatLocalizedNumber(String(seg.val).padStart(2, '0'), language)}
                              </span>
                              <span className="text-[10px] font-medium text-[#6B7280] mt-1 block">
                                {seg.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons & Live Participant Counter */}
                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setContestModalOpen(true)}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#143D29] hover:bg-[#1E5638] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                    >
                      <Scale className="w-4 h-4 text-[#B4924A]" aria-hidden="true" />
                      <span>{contestBannerCopy.ctaBtn}</span>
                    </button>

                    {onOpenAnimalDeepLink && (
                      <button
                        type="button"
                        onClick={() => onOpenAnimalDeepLink(contestTagText)}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-neutral-200 text-[#111827] text-xs sm:text-sm font-medium hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#143D29]" aria-hidden="true" />
                        <span>{contestBannerCopy.inspectAnimalBtn}</span>
                      </button>
                    )}

                    <span className="text-xs font-semibold text-[#6B7280] tabular-nums ml-auto">
                      {formatLocalizedNumber(contestEntries.length, language)}{' '}
                      {contestBannerCopy.entriesSuffix}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Trust & Quality Badges (4-Column Grid) */}
      <section className="py-20 lg:py-24 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#143D29] mb-3">
              {t.home.trustBadges.eyebrow}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight text-balance">
              {t.home.trustBadges.title}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.home.trustBadges.items.map((item, idx) => {
              const Icon = trustIcons[idx] || ShieldCheck;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-8 lg:p-10 border border-neutral-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col justify-between hover:-translate-y-1 transition-all duration-300"
                >
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center text-[#143D29] mb-6">
                      <Icon className="w-6 h-6" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-[#111827] mb-2.5">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#4B5563] leading-relaxed font-normal">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Explore Our Farm & Collections (2 Luxury Interactive Category Showcase Cards) */}
      <section className="py-20 lg:py-28 bg-white border-y border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#143D29] mb-3">
              {showcaseCopy.eyebrow}
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#111827] tracking-tight text-balance">
              {showcaseCopy.title}
            </h2>
            <p className="text-base text-[#4B5563] mt-3 leading-relaxed font-normal">
              {showcaseCopy.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
            {/* Showcase Card 1: Cattle & Qurbani Collection */}
            <article
              onClick={() => onNavigate('cattle')}
              className="group relative min-h-[420px] sm:min-h-[460px] rounded-2xl overflow-hidden border border-neutral-200/80 bg-neutral-900 flex flex-col justify-end cursor-pointer shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-xl transition-all duration-300"
            >
              <SafeImage
                src={CATTLE_SHOWCASE_IMAGE}
                alt={showcaseCopy.cattleCard.title}
                fallbackTitle={showcaseCopy.cattleCard.title}
                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
              />

              <div className="relative z-10 p-6 sm:p-8">
                <div className="rounded-xl bg-white/95 backdrop-blur-md border border-white/60 p-6 sm:p-7 text-[#111827]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-[#143D29] uppercase tracking-wider">
                      {showcaseCopy.cattleCard.eyebrow}
                    </span>
                    <span className="text-xs font-medium text-[#6B7280] tabular-nums">
                      {formatLocalizedNumber(cattleList.length, language)}{' '}
                      {showcaseCopy.cattleCard.countSuffix} ·{' '}
                      <span className="text-[#143D29] font-semibold">
                        {formatLocalizedNumber(availableCattleCount, language)}{' '}
                        {showcaseCopy.cattleCard.availableSuffix}
                      </span>
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] mb-2">
                    {showcaseCopy.cattleCard.title}
                  </h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed mb-6 font-normal">
                    {showcaseCopy.cattleCard.desc}
                  </p>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('cattle');
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#143D29] hover:bg-[#1E5638] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <span>{showcaseCopy.cattleCard.cta}</span>
                    <ArrowRight className="w-4 h-4 text-[#B4924A]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>

            {/* Showcase Card 2: Other Livestock */}
            <article
              onClick={() => onNavigate('livestock')}
              className="group relative min-h-[420px] sm:min-h-[460px] rounded-2xl overflow-hidden border border-neutral-200/80 bg-neutral-900 flex flex-col justify-end cursor-pointer shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-xl transition-all duration-300"
            >
              <SafeImage
                src={LIVESTOCK_SHOWCASE_IMAGE}
                alt={showcaseCopy.livestockCard.title}
                fallbackTitle={showcaseCopy.livestockCard.title}
                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
              />

              <div className="relative z-10 p-6 sm:p-8">
                <div className="rounded-xl bg-white/95 backdrop-blur-md border border-white/60 p-6 sm:p-7 text-[#111827]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-[#143D29] uppercase tracking-wider">
                      {showcaseCopy.livestockCard.eyebrow}
                    </span>
                    <span className="text-xs font-medium text-[#6B7280] tabular-nums">
                      {formatLocalizedNumber(otherLivestock.length, language)}{' '}
                      {showcaseCopy.livestockCard.countSuffix} ·{' '}
                      <span className="text-[#143D29] font-semibold">
                        {formatLocalizedNumber(availableLivestockCount, language)}{' '}
                        {showcaseCopy.livestockCard.availableSuffix}
                      </span>
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] mb-2">
                    {showcaseCopy.livestockCard.title}
                  </h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed mb-6 font-normal">
                    {showcaseCopy.livestockCard.desc}
                  </p>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate('livestock');
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#143D29] hover:bg-[#1E5638] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <span>{showcaseCopy.livestockCard.cta}</span>
                    <ArrowRight className="w-4 h-4 text-[#B4924A]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 5. Facebook Community Banner & Customer Reviews */}
      <section className="py-20 lg:py-28 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Dedicated Official Ohee Agro Facebook Community Card */}
          <div className="rounded-2xl bg-white text-[#111827] border border-neutral-200/80 p-8 sm:p-10 lg:p-12 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden relative">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-8">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#143D29] mb-2">
                  {t.home.facebookBanner.eyebrow}
                </p>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#111827] text-balance mb-3">
                  {t.home.facebookBanner.title}
                </h2>
                <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed max-w-2xl mb-8 font-normal">
                  {t.home.facebookBanner.desc}
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href={siteConfig.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#143D29] hover:bg-[#1E5638] text-white font-medium text-sm whitespace-nowrap shrink-0 transition-colors shadow-xs"
                  >
                    <span>{t.home.facebookBanner.cta}</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>

                  <a
                    href={siteConfig.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-neutral-200 text-[#111827] font-medium text-sm whitespace-nowrap shrink-0 hover:bg-neutral-50 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#143D29]" aria-hidden="true" />
                    <span>{t.home.facebookBanner.secondaryCta}</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-4 bg-neutral-50 rounded-2xl p-7 border border-neutral-200/80 space-y-4">
                <div>
                  <p className="text-xs text-[#143D29] font-semibold uppercase tracking-wider">
                    {siteConfig.facebookHandle}
                  </p>
                  <p className="text-lg font-bold text-[#111827] mt-1">{t.footer.facebook.title}</p>
                </div>
                <div className="pt-3.5 border-t border-neutral-200 space-y-2 text-sm text-[#4B5563]">
                  <p className="tabular-nums font-medium">{t.home.facebookBanner.statsFollowers}</p>
                  <p className="tabular-nums text-[#143D29] font-bold">
                    {t.home.facebookBanner.statsRating}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Reviews */}
          <div>
            <div className="max-w-xl mb-10">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#143D29] mb-2">
                {t.home.testimonials.eyebrow}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
                {t.home.testimonials.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {t.home.testimonials.items.map((review, idx) => (
                <blockquote
                  key={idx}
                  className="rounded-2xl bg-white border border-neutral-200/80 p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col justify-between"
                >
                  <div>
                    <Quote className="w-6 h-6 text-[#B4924A] mb-4" strokeWidth={1.5} aria-hidden="true" />
                    <p className="text-sm sm:text-[15px] text-[#4B5563] leading-relaxed mb-6 font-normal">
                      “{review.quote}”
                    </p>
                  </div>
                  <footer className="pt-4 border-t border-neutral-100">
                    <cite className="not-italic font-bold text-sm text-[#111827] block">
                      {review.author}
                    </cite>
                    <span className="text-xs text-[#6B7280]">{review.role}</span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </div>
      </section>

      {contestModalOpen && <WeightContestModal onClose={() => setContestModalOpen(false)} />}
    </main>
  );
}
