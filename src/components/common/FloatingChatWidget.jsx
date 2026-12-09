import React, { useEffect, useRef, useState } from 'react';
import { CalendarCheck, ExternalLink, MessageCircle, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';

export default function FloatingChatWidget({ onNavigate }) {
  const { t } = useLanguage();
  const { siteConfig } = useStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label={t.floatingChat.title}
          className="w-76 sm:w-80 rounded-2xl bg-[#FAF9F6] border border-[#1B4332]/20 shadow-2xl p-4"
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="text-sm font-bold text-[#1B4332]">{t.floatingChat.title}</h3>
              <p className="text-xs text-[#1F2937]/70 mt-0.5 leading-relaxed">
                {t.floatingChat.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.floatingChat.closeLabel}
              className="p-1 rounded-md text-[#1F2937]/60 hover:text-[#1B4332] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 mt-3">
            <a
              href={siteConfig.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs font-semibold hover:bg-[#143326] transition-colors"
            >
              <span>{t.floatingChat.whatsappCta}</span>
              <MessageCircle className="w-4 h-4 text-[#D4A373] shrink-0" aria-hidden="true" />
            </a>

            <a
              href={siteConfig.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-[#1B4332]/15 text-[#1B4332] text-xs font-semibold hover:border-[#1B4332]/35 transition-colors"
            >
              <span>{t.floatingChat.facebookCta}</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate('about');
              }}
              className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#D4A373]/25 text-[#1B4332] text-xs font-semibold hover:bg-[#D4A373]/38 transition-colors cursor-pointer"
            >
              <span>{t.floatingChat.visitCta}</span>
              <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? t.floatingChat.closeLabel : t.floatingChat.openLabel}
        className="inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#1B4332] text-[#FAF9F6] border border-[#D4A373]/40 shadow-xl hover:bg-[#143326] active:scale-[0.98] transition-all cursor-pointer"
      >
        {open ? (
          <X className="w-5 h-5 text-[#D4A373]" aria-hidden="true" />
        ) : (
          <MessageCircle className="w-5 h-5 text-[#D4A373]" aria-hidden="true" />
        )}
        <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
          {t.floatingChat.openLabel}
        </span>
      </button>
    </div>
  );
}
