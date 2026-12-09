import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Menu, MessageCircle, PhoneCall, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';

const BRAND_LOGO_PATH = '/assets/aistudio/OHEE_Agro_Farm_Emblem_1dff286b.png';

export default function Navbar({ currentPage, onNavigate }) {
  const { language, setLanguage, t } = useLanguage();
  const { siteConfig } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [orderMenuOpen, setOrderMenuOpen] = useState(false);
  const orderMenuRef = useRef(null);

  const navItems = [
    { id: 'home', label: t.nav.links.home },
    { id: 'cattle', label: t.nav.links.cattle },
    { id: 'livestock', label: t.nav.links.livestock },
    { id: 'calculator', label: t.nav.links.calculator },
    { id: 'about', label: t.nav.links.about },
  ];

  useEffect(() => {
    function handleOutsideClick(event) {
      if (orderMenuRef.current && !orderMenuRef.current.contains(event.target)) {
        setOrderMenuOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setOrderMenuOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleNavClick = (pageId) => {
    onNavigate(pageId);
    setMobileOpen(false);
    setOrderMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-xl border-b border-neutral-200/70 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[84px] flex items-center justify-between gap-6">
        {/* Brand Logo cleanly scaled (h-11 to h-12) */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="flex items-center gap-3.5 whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#143D29] rounded-xl"
        >
          <img
            src={BRAND_LOGO_PATH}
            alt={t.nav.brand}
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"
          />
          <div>
            <span className="font-display-en text-xl sm:text-2xl font-bold tracking-tight text-[#111827] block leading-none">
              {t.nav.brand}
            </span>
            <span className="text-[11px] font-medium text-[#6B7280] tracking-wider uppercase mt-1 block">
              {language === 'bn' ? 'প্রাকৃতিক ও নিরাপদ খামার' : 'Natural & Ethical Farm'}
            </span>
          </div>
        </a>

        {/* Desktop Navigation Links — Noticeably Larger 16-17px Typography with Generous Spacing */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-8 lg:gap-10">
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-[16px] lg:text-[17px] tracking-normal transition-colors duration-150 ${
                  isActive
                    ? 'text-[#143D29] font-semibold'
                    : 'text-[#111827] font-medium hover:text-[#143D29]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#143D29] rounded-full"
                    aria-hidden="true"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right Controls: 15px Language Switcher + Sleek Forest Green CTA */}
        <div className="flex items-center gap-3.5 shrink-0">
          {/* Clear 15px বাংলা | EN Switcher */}
          <div
            role="group"
            aria-label={t.nav.languageAria}
            className="inline-flex items-center p-1 rounded-full bg-neutral-100 border border-neutral-200/80 shrink-0"
          >
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              aria-pressed={language === 'bn'}
              className={`px-3.5 py-1 text-[15px] rounded-full whitespace-nowrap transition-all duration-150 cursor-pointer ${
                language === 'bn'
                  ? 'bg-[#143D29] text-white font-semibold shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827] font-medium'
              }`}
            >
              {t.nav.languageShortBn}
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`px-3.5 py-1 text-[15px] font-display-en rounded-full whitespace-nowrap transition-all duration-150 cursor-pointer ${
                language === 'en'
                  ? 'bg-[#143D29] text-white font-semibold shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827] font-medium'
              }`}
            >
              {t.nav.languageShortEn}
            </button>
          </div>

          {/* Sleek Primary CTA Button */}
          <div className="relative hidden sm:block" ref={orderMenuRef}>
            <button
              type="button"
              onClick={() => setOrderMenuOpen((prev) => !prev)}
              aria-expanded={orderMenuOpen}
              aria-haspopup="dialog"
              className="inline-flex items-center gap-2 text-[15px] font-medium px-6 py-2.5 rounded-full bg-[#143D29] hover:bg-[#1E5638] text-white whitespace-nowrap shadow-xs active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#B4924A]" aria-hidden="true" />
              <span>{t.nav.ctaOrderChannel}</span>
            </button>

            {orderMenuOpen && (
              <div
                role="dialog"
                aria-label={t.nav.orderPopover.title}
                className="absolute right-0 mt-3 w-84 rounded-2xl bg-white border border-neutral-200 shadow-[0_12px_40px_rgba(0,0,0,0.08)] p-5 z-50 text-[#111827]"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#111827]">
                      {t.nav.orderPopover.title}
                    </h3>
                    <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
                      {t.nav.orderPopover.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrderMenuOpen(false)}
                    aria-label={t.nav.orderPopover.closeLabel}
                    className="p-1 text-[#6B7280] hover:text-[#111827] rounded-md cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2 mt-4">
                  <a
                    href={siteConfig.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 hover:border-neutral-300 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111827]">
                        {t.nav.orderPopover.facebookLabel}
                      </p>
                      <p className="text-xs text-[#6B7280] truncate">
                        {siteConfig.facebookHandle}
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#111827] shrink-0" aria-hidden="true" />
                  </a>

                  <a
                    href={siteConfig.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#143D29] text-white hover:bg-[#1E5638] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">
                        {t.nav.orderPopover.whatsappLabel}
                      </p>
                      <p className="text-xs text-white/90 tabular-nums font-semibold">
                        {language === 'bn' ? siteConfig.phoneBn || siteConfig.phone : siteConfig.phone}
                      </p>
                    </div>
                    <PhoneCall className="w-4 h-4 text-[#B4924A] shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t.nav.mobileMenuClose : t.nav.mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-full bg-neutral-100 text-[#111827] border border-neutral-200 hover:bg-neutral-200 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-neutral-200 bg-white text-[#111827] px-5 py-6 space-y-4 shadow-lg">
          <nav aria-label="Mobile" className="flex flex-col space-y-2">
            {navItems.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-4 py-3 rounded-xl text-[17px] font-medium transition-colors ${
                    isActive
                      ? 'bg-neutral-100 text-[#143D29] font-semibold'
                      : 'text-[#111827] hover:bg-neutral-50'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-neutral-200 grid grid-cols-1 gap-2">
            <a
              href={siteConfig.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#143D29] text-white text-[15px] font-medium shadow-xs hover:bg-[#1E5638]"
            >
              <MessageCircle className="w-4 h-4 text-[#B4924A]" aria-hidden="true" />
              <span>{t.nav.ctaOrderChannel}</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
