import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Sprout,
  User,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { FARM_CONTACT, HERO_IMAGE } from '../../data/farmData';
import { buildFarmVisitMessage, buildWhatsAppLink } from '../../utils/farmFilters';
import SafeImage from '../common/SafeImage';

export default function AboutContactPage() {
  const { language, t } = useLanguage();
  const { siteConfig, addInquiry } = useStore();
  const pageCopy = t.aboutPage;

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('2026-05-20');
  const [purposeKey, setPurposeKey] = useState('cattleVisit');
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState(false);
  const [copiedFacebook, setCopiedFacebook] = useState(false);
  const [mapMode, setMapMode] = useState('live');

  const purposeOptions = [
    { key: 'cattleVisit', label: pageCopy.visitForm.purposes.cattleVisit },
    { key: 'exoticLivestockVisit', label: pageCopy.visitForm.purposes.exoticLivestockVisit },
    { key: 'jointQurbaniInquiry', label: pageCopy.visitForm.purposes.jointQurbaniInquiry },
  ];

  const selectedPurposeLabel =
    purposeOptions.find((opt) => opt.key === purposeKey)?.label ||
    pageCopy.visitForm.purposes.cattleVisit;

  const formattedMessage = useMemo(
    () =>
      buildFarmVisitMessage(
        {
          name: name || (language === 'bn' ? 'অতিথি' : 'Visitor'),
          phone: phone || '—',
          date,
          purposeLabel: selectedPurposeLabel,
          notes,
        },
        language
      ),
    [name, phone, date, selectedPurposeLabel, notes, language]
  );

  const isFormValid = name.trim().length > 0 && phone.trim().length > 0 && date.trim().length > 0;

  const logVisitInquiry = (channel, exactMessage) => {
    addInquiry({
      type: 'visit',
      customerName: name.trim(),
      customerPhone: phone.trim(),
      subject: {
        bn: `খামার ভিজিট বুকিং (${date} · ${t.aboutPage.visitForm.purposes[purposeKey]})`,
        en: `Farm Visit Booking (${date} · ${t.aboutPage.visitForm.purposes[purposeKey]})`,
      },
      message: exactMessage,
      channel,
    });
  };

  const handleCopyForFacebook = async () => {
    if (!isFormValid) {
      setValidationError(true);
      return;
    }
    setValidationError(false);

    const exactMessage = buildFarmVisitMessage(
      {
        name,
        phone,
        date,
        purposeLabel: selectedPurposeLabel,
        notes,
      },
      language
    );

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(exactMessage);
      }
    } catch {
      // Clipboard may be restricted in sandboxed browsers; feedback link remains available.
    }

    logVisitInquiry('facebook', exactMessage);
    setCopiedFacebook(true);
    setTimeout(() => setCopiedFacebook(false), 5000);
  };

  const handleWhatsAppClick = (e) => {
    if (!isFormValid) {
      e.preventDefault();
      setValidationError(true);
    } else {
      setValidationError(false);
      const exactMessage = buildFarmVisitMessage(
        {
          name,
          phone,
          date,
          purposeLabel: selectedPurposeLabel,
          notes,
        },
        language
      );
      logVisitInquiry('whatsapp', exactMessage);
    }
  };

  const pillarIcons = [HeartHandshake, Sprout, ShieldCheck];

  return (
    <main className="min-h-screen bg-[#FAFAFA] pb-20 text-[#111827]">
      {/* Page Header */}
      <section className="bg-white text-[#111827] py-12 lg:py-16 border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs sm:text-sm font-semibold text-[#143D29] tracking-wider uppercase mb-2">
            {pageCopy.header.eyebrow}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111827] mb-4">
            {pageCopy.header.title}
          </h1>
          <p className="text-sm sm:text-base text-[#4B5563] max-w-2xl leading-relaxed">
            {pageCopy.header.subtitle}
          </p>
        </div>
      </section>

      {/* 1. Our Farming Philosophy */}
      <section className="py-14 lg:py-18 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs sm:text-sm font-semibold text-[#143D29] tracking-wider uppercase mb-2">
            {pageCopy.philosophy.eyebrow}
          </p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#111827] tracking-tight mb-3">
            {pageCopy.philosophy.title}
          </h2>
          <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
            {pageCopy.philosophy.subtitle}
          </p>
        </div>

        {/* 3 Philosophy Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {pageCopy.philosophy.pillars.map((pillar, idx) => {
            const Icon = pillarIcons[idx] || ShieldCheck;
            return (
              <article
                key={idx}
                className="bg-white rounded-2xl border border-neutral-200/80 p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-[#143D29]/5 text-[#143D29] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-[#143D29] bg-[#143D29]/5 px-2.5 py-1 rounded-full tabular-nums">
                      {pillar.metric}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#111827] mb-2">{pillar.title}</h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed">{pillar.desc}</p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Visual Farm Showcase + Daily Hygiene Standards */}
        <div className="bg-white rounded-3xl border border-neutral-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div className="lg:col-span-5 min-h-[260px] bg-neutral-100">
            <SafeImage
              src={HERO_IMAGE}
              alt={pageCopy.header.title}
              fallbackTitle={t.nav.brand}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
            <h3 className="text-xl sm:text-2xl font-bold text-[#111827] mb-5">
              {pageCopy.philosophy.standardsTitle}
            </h3>
            <ul className="space-y-3.5">
              {pageCopy.philosophy.standards.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm sm:text-base text-[#4B5563]">
                  <span className="w-6 h-6 rounded-full bg-[#143D29] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 2. Farm Visit Booking Form + 3. Direct Facebook Card & Tarakandi Location Map */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Farm Visit Booking Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-neutral-200/80 p-7 sm:p-9 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <p className="text-xs sm:text-sm font-semibold text-[#143D29] tracking-wider uppercase mb-2">
            {pageCopy.visitForm.eyebrow}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mb-2">
            {pageCopy.visitForm.title}
          </h2>
          <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
            {pageCopy.visitForm.subtitle}
          </p>

          <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="visit-name"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[#143D29]" aria-hidden="true" />
                  <span>{pageCopy.visitForm.nameLabel}</span>
                </label>
                <input
                  id="visit-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (validationError) setValidationError(false);
                  }}
                  placeholder={pageCopy.visitForm.namePlaceholder}
                  className="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-[#111827] placeholder:text-neutral-400 focus:outline-none focus:border-[#143D29] focus:bg-white transition-all"
                />
              </div>

              <div>
                <label
                  htmlFor="visit-phone"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] mb-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#143D29]" aria-hidden="true" />
                  <span>{pageCopy.visitForm.phoneLabel}</span>
                </label>
                <input
                  id="visit-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (validationError) setValidationError(false);
                  }}
                  placeholder={pageCopy.visitForm.phonePlaceholder}
                  className="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-[#111827] placeholder:text-neutral-400 focus:outline-none focus:border-[#143D29] focus:bg-white transition-all tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="visit-date"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] mb-1.5"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#143D29]" aria-hidden="true" />
                  <span>{pageCopy.visitForm.dateLabel}</span>
                </label>
                <input
                  id="visit-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (validationError) setValidationError(false);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-[#111827] focus:outline-none focus:border-[#143D29] focus:bg-white transition-all tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="visit-purpose"
                  className="block text-xs font-semibold text-[#111827] mb-1.5"
                >
                  {pageCopy.visitForm.purposeLabel}
                </label>
                <select
                  id="visit-purpose"
                  value={purposeKey}
                  onChange={(e) => setPurposeKey(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-[#111827] focus:outline-none focus:border-[#143D29] focus:bg-white transition-all"
                >
                  {purposeOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="visit-notes"
                className="block text-xs font-semibold text-[#111827] mb-1.5"
              >
                {pageCopy.visitForm.notesLabel}
              </label>
              <textarea
                id="visit-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={pageCopy.visitForm.notesPlaceholder}
                className="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-[#111827] placeholder:text-neutral-400 focus:outline-none focus:border-[#143D29] focus:bg-white transition-all"
              />
            </div>

            {/* Live Message Preview */}
            <div className="bg-neutral-50 rounded-2xl border border-neutral-100 p-4">
              <p className="text-xs font-semibold text-[#143D29] mb-1.5">
                {pageCopy.visitForm.previewLabel}
              </p>
              <pre className="text-xs text-[#4B5563] whitespace-pre-wrap font-sans leading-relaxed">
                {formattedMessage}
              </pre>
            </div>

            {validationError && (
              <p
                role="alert"
                className="text-xs sm:text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
              >
                {pageCopy.visitForm.validationMissing}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={buildWhatsAppLink(
                  buildFarmVisitMessage(
                    {
                      name,
                      phone,
                      date,
                      purposeLabel: selectedPurposeLabel,
                      notes,
                    },
                    language
                  ),
                  siteConfig.whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppClick}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#143D29] hover:bg-[#0B2519] text-white text-sm font-semibold shadow-sm transition-all whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                <span>{pageCopy.visitForm.sendWhatsappBtn}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyForFacebook}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-neutral-200 text-[#111827] text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedFacebook ? (
                  <Check className="w-4 h-4 text-[#143D29]" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                )}
                <span>{pageCopy.visitForm.copyMessengerBtn}</span>
              </button>
            </div>

            {copiedFacebook && (
              <div className="flex flex-wrap items-center gap-3 text-xs bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-[#143D29]">
                <span className="font-medium">{pageCopy.visitForm.copiedNotice}</span>
                <a
                  href={siteConfig.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline inline-flex items-center gap-1"
                >
                  <span>{pageCopy.visitForm.openFacebookLink}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            )}
          </form>
        </div>

        {/* Right: Direct Facebook Page Card & Interactive Tarakandi Location Map */}
        <div className="lg:col-span-5 space-y-6">
          {/* Official Facebook Page Card */}
          <div className="bg-white text-[#111827] rounded-3xl border border-neutral-200/80 p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <span className="text-xs font-semibold text-[#143D29] bg-[#143D29]/5 px-2.5 py-1 rounded-full uppercase tracking-wider">
                {pageCopy.facebookLocation.facebookBadge}
              </span>
              <span className="text-xs text-neutral-400 font-display-en">
                {siteConfig.facebookHandle}
              </span>
            </div>

            <h3 className="text-xl font-bold leading-snug mb-2 text-[#111827]">
              {pageCopy.facebookLocation.facebookTitle}
            </h3>
            <p className="text-sm text-[#4B5563] leading-relaxed mb-4">
              {pageCopy.facebookLocation.facebookDesc}
            </p>
            <p className="text-xs font-medium text-[#143D29] mb-5 tabular-nums">
              {pageCopy.facebookLocation.facebookStats}
            </p>

            <a
              href={siteConfig.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#143D29] hover:bg-[#0B2519] text-white text-sm font-semibold shadow-sm transition-all"
            >
              <span>{pageCopy.facebookLocation.facebookCta}</span>
              <ExternalLink className="w-4 h-4 text-emerald-300" aria-hidden="true" />
            </a>
          </div>

          {/* Interactive Tarakandi, Jamalpur Farm Location Map Card */}
          <div
            data-testid="farm-location-map-card"
            className="bg-white rounded-2xl border border-[#1B4332]/12 overflow-hidden"
          >
            <div className="p-5 sm:p-6 border-b border-[#1B4332]/10 space-y-3">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-xs font-semibold text-[#9C6B3B] mb-1">
                    {pageCopy.facebookLocation.mapEyebrow}
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-[#1B4332]">
                    {pageCopy.facebookLocation.mapTitle}
                  </h3>
                </div>
                <span className="text-xs text-[#1F2937]/65 tabular-nums font-display-en pt-0.5">
                  {FARM_CONTACT.coordinatesLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div
                  role="tablist"
                  aria-label={pageCopy.facebookLocation.mapTitle}
                  className="inline-flex rounded-lg bg-[#FAF9F6] border border-[#1B4332]/15 p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mapMode === 'live'}
                    onClick={() => setMapMode('live')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      mapMode === 'live'
                        ? 'bg-[#1B4332] text-[#FAF9F6]'
                        : 'text-[#1F2937]/75 hover:text-[#1B4332]'
                    }`}
                  >
                    {pageCopy.facebookLocation.mapViewLive}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mapMode === 'guide'}
                    onClick={() => setMapMode('guide')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      mapMode === 'guide'
                        ? 'bg-[#1B4332] text-[#FAF9F6]'
                        : 'text-[#1F2937]/75 hover:text-[#1B4332]'
                    }`}
                  >
                    {pageCopy.facebookLocation.mapViewGuide}
                  </button>
                </div>

                <a
                  href={FARM_CONTACT.osmFullUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:text-[#9C6B3B] transition-colors"
                >
                  <span>{pageCopy.facebookLocation.mapOpenFull}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Interactive Live Map (OpenStreetMap) OR Bespoke Tarakandi Route Guide */}
            <div className="relative bg-[#F2EFE8] border-b border-[#1B4332]/10">
              {mapMode === 'live' ? (
                <div className="relative w-full h-[270px]">
                  <iframe
                    title={pageCopy.facebookLocation.mapTitle}
                    src={FARM_CONTACT.osmEmbedUrl}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full border-0 block"
                  />
                  <div className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-[#1B4332]/90 text-[#FAF9F6] text-[11px] font-semibold shadow-sm backdrop-blur-xs">
                    {pageCopy.facebookLocation.mapPins.farm} · {FARM_CONTACT.coordinatesLabel}
                  </div>
                </div>
              ) : (
                <svg
                  viewBox="0 0 460 230"
                  className="w-full h-auto block"
                  role="img"
                  aria-label={pageCopy.facebookLocation.mapTitle}
                >
                  {/* Land Parcels */}
                  <rect width="460" height="230" fill="#F2EFE8" />
                  <path d="M235 28 H430 V195 H235 Z" fill="#E3ECDF" rx="12" />
                  <path d="M260 52 H405 V172 H260 Z" fill="#D5E3CF" rx="8" />

                  {/* Sarishabari-Tarakandi Highway */}
                  <path
                    d="M42 0 V230"
                    stroke="#D4C7B4"
                    strokeWidth="22"
                    strokeLinecap="round"
                  />
                  <path
                    d="M42 0 V230"
                    stroke="#FAF9F6"
                    strokeWidth="2"
                    strokeDasharray="8 8"
                  />

                  {/* Pogaldigha Farm Link Road */}
                  <path
                    d="M42 128 H295"
                    stroke="#D4A373"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <path
                    d="M42 128 H295"
                    stroke="#FAF9F6"
                    strokeWidth="1.5"
                    strokeDasharray="6 6"
                  />

                  {/* Tarakandi Rail Junction Marker */}
                  <circle cx="42" cy="48" r="7" fill="#1F2937" />
                  <text x="58" y="52" fontSize="11" fontWeight="600" fill="#1F2937">
                    {pageCopy.facebookLocation.mapPins.station}
                  </text>

                  {/* Highway Label */}
                  <text x="58" y="206" fontSize="10.5" fontWeight="600" fill="#6B7280">
                    {pageCopy.facebookLocation.mapPins.highway}
                  </text>

                  {/* Jamuna Fertilizer Crossing Landmark */}
                  <rect x="115" y="114" width="16" height="16" rx="4" fill="#9C6B3B" />
                  <text x="108" y="103" fontSize="10.5" fontWeight="600" fill="#1F2937">
                    {pageCopy.facebookLocation.mapPins.junction}
                  </text>

                  {/* Road Duration Label */}
                  <text x="145" y="148" fontSize="10" fontWeight="600" fill="#6B5136">
                    {pageCopy.facebookLocation.mapPins.road}
                  </text>

                  {/* Ohee Agro Farm Pin */}
                  <circle cx="318" cy="118" r="24" fill="#1B4332" fillOpacity="0.14" />
                  <circle cx="318" cy="118" r="14" fill="#1B4332" />
                  <circle cx="318" cy="118" r="5" fill="#D4A373" />
                  <rect x="248" y="64" width="140" height="28" rx="6" fill="#1B4332" />
                  <text
                    x="318"
                    y="82"
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="700"
                    fill="#FAF9F6"
                  >
                    {pageCopy.facebookLocation.mapPins.farm}
                  </text>
                </svg>
              )}
            </div>

            <div className="p-5 sm:p-6 space-y-3.5 text-sm">
              <div className="flex items-start gap-2.5 text-[#1F2937]">
                <MapPin className="w-4 h-4 text-[#1B4332] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1B4332]">
                    {siteConfig.farmAddress?.[language] || pageCopy.facebookLocation.mapAddress}
                  </p>
                  <p className="text-xs text-[#1F2937]/70 mt-1 leading-relaxed">
                    {pageCopy.facebookLocation.mapRouteNote}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-xs text-[#1F2937]/75">
                <Clock className="w-4 h-4 text-[#9C6B3B] shrink-0" aria-hidden="true" />
                <span>{pageCopy.facebookLocation.mapHours}</span>
              </div>

              <div className="pt-2 flex flex-wrap gap-2.5">
                <a
                  href={FARM_CONTACT.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs font-semibold hover:bg-[#143326] transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
                  <span>{pageCopy.facebookLocation.mapDirectionsCta}</span>
                </a>

                <a
                  href={`tel:${String(siteConfig.phone).replace(/[^\d+]/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#1B4332]/25 text-[#1B4332] text-xs font-semibold hover:bg-[#1B4332]/5 transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pageCopy.facebookLocation.mapCallCta}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
