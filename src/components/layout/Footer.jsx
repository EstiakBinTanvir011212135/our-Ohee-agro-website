import React from 'react';
import { Clock, ExternalLink, Lock, Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';

export default function Footer({ onNavigate }) {
  const { language, t } = useLanguage();
  const { siteConfig } = useStore();

  const quickLinks = [
    { id: 'home', label: t.nav.links.home },
    { id: 'cattle', label: t.nav.links.cattle },
    { id: 'livestock', label: t.nav.links.livestock },
    { id: 'calculator', label: t.nav.links.calculator },
    { id: 'about', label: t.nav.links.about },
  ];

  const phoneDisplay = language === 'bn' ? siteConfig.phoneBn || siteConfig.phone : siteConfig.phone;
  const phoneHref = `tel:${String(siteConfig.phone).replace(/[^\d+]/g, '')}`;
  const emailHref = `mailto:${siteConfig.email}`;

  return (
    <footer className="bg-[#111827] text-neutral-300 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Column 1: Brand & Story */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/aistudio/OHEE_Agro_Farm_Emblem_1dff286b.png"
                alt={t.nav.brand}
                className="w-11 h-11 rounded-full object-contain shrink-0 bg-white p-0.5 shadow-sm"
              />
              <div>
                <span className="font-display-en text-xl font-bold tracking-tight text-white block leading-none">
                  {t.nav.brand}
                </span>
                <span className="text-[11px] font-medium text-neutral-400 tracking-wider uppercase mt-1.5 block">
                  {language === 'bn' ? 'প্রাকৃতিক ও নিরাপদ খামার' : 'Natural & Ethical Farm'}
                </span>
              </div>
            </div>

            <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
              {t.footer.aboutDesc}
            </p>

            {/* Official Facebook Page Card */}
            <div className="pt-2">
              <a
                href={siteConfig.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-neutral-800/80 border border-neutral-700/80 hover:bg-neutral-700 text-sm font-medium text-white transition-all shadow-sm"
              >
                <span>{t.footer.facebook.cta}</span>
                <ExternalLink className="w-4 h-4 text-neutral-400" aria-hidden="true" />
              </a>
              <p className="text-xs text-neutral-400 mt-2">
                {siteConfig.facebookHandle} · {t.footer.facebook.followersLabel}
              </p>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase mb-4">
              {t.footer.quickLinksTitle}
            </h3>
            <ul className="space-y-3 text-sm">
              {quickLinks.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.id);
                    }}
                    className="text-neutral-400 hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Commitments / Services */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase mb-4">
              {t.footer.servicesTitle}
            </h3>
            <ul className="space-y-3 text-sm text-neutral-400">
              {t.footer.services.map((service, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#143D29] shrink-0" />
                  <span>{service}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Farm Address & Contact Info */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase mb-4">
              {t.footer.contactTitle}
            </h3>
            <ul className="space-y-3.5 text-sm text-neutral-300">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-neutral-400 shrink-0 mt-1" aria-hidden="true" />
                <span className="leading-relaxed text-neutral-400">
                  {siteConfig.farmAddress?.[language] || t.footer.address}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
                <a
                  href={phoneHref}
                  className="hover:text-white transition-colors tabular-nums text-neutral-300 font-medium"
                >
                  {phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
                <a
                  href={emailHref}
                  className="hover:text-white transition-colors text-neutral-300"
                >
                  {siteConfig.email}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
                <span className="text-neutral-400">{t.footer.hours}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar + Subtle Admin Lock Icon */}
        <div className="mt-14 pt-8 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-400">
          <p>{t.footer.copyright}</p>
          <div className="flex items-center gap-4">
            <p>{t.footer.bottomNote}</p>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('admin');
              }}
              aria-label={t.footer.adminLinkLabel}
              title={t.footer.adminLinkLabel}
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
