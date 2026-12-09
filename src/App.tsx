/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { StoreProvider, useStore } from './context/StoreContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './components/pages/HomePage';
import CattlePage from './components/pages/CattlePage';
import OtherLivestockPage from './components/pages/OtherLivestockPage';
import CalculatorPage from './components/pages/CalculatorPage';
import AboutContactPage from './components/pages/AboutContactPage';
import QuickChatBookingWidget from './components/QuickChatBookingWidget';
import AdminLogin from './components/admin/AdminLogin';
import AdminDashboard from './components/admin/AdminDashboard';
import {
  findAnimalByTag,
  parseDeepLinkAnimalTag,
  stripTagHash,
} from './utils/viralContestHelpers';

type PageId = 'home' | 'cattle' | 'livestock' | 'calculator' | 'about' | 'admin';

const VALID_PAGES: PageId[] = ['home', 'cattle', 'livestock', 'calculator', 'about', 'admin'];

function getPageFromLocation(): PageId {
  if (typeof window === 'undefined') {
    return 'home';
  }
  const pathname = window.location.pathname.replace(/\/+$/, '');
  if (pathname === '/admin') {
    return 'admin';
  }
  const rawHash = window.location.hash.replace(/^#/, '') as PageId;
  return VALID_PAGES.includes(rawHash) ? rawHash : 'home';
}

function AppShell() {
  const { language } = useLanguage();
  const { isAdminAuthenticated, siteConfig, cattleList, otherLivestock } = useStore();

  const [initialDeepLink] = useState(() => {
    if (typeof window === 'undefined') return null;
    const tag = parseDeepLinkAnimalTag(window.location.search, window.location.hash);
    if (!tag) return null;
    return findAnimalByTag(tag, cattleList, otherLivestock);
  });

  const [currentPage, setCurrentPage] = useState<PageId>(() =>
    initialDeepLink ? initialDeepLink.kind : getPageFromLocation()
  );
  const [deepLinkedTarget, setDeepLinkedTarget] = useState<{
    kind: 'cattle' | 'livestock';
    tag: string;
  } | null>(() =>
    initialDeepLink
      ? {
          kind: initialDeepLink.kind,
          tag: initialDeepLink.animal.tag || initialDeepLink.animal.tagId,
        }
      : null
  );

  useEffect(() => {
    const syncLocation = () => {
      const deepTag = parseDeepLinkAnimalTag(window.location.search, window.location.hash);
      if (deepTag) {
        const match = findAnimalByTag(deepTag, cattleList, otherLivestock);
        if (match) {
          setCurrentPage(match.kind);
          setDeepLinkedTarget({
            kind: match.kind,
            tag: match.animal.tag || match.animal.tagId,
          });
          return;
        }
      }
      setCurrentPage(getPageFromLocation());
    };
    window.addEventListener('hashchange', syncLocation);
    window.addEventListener('popstate', syncLocation);
    return () => {
      window.removeEventListener('hashchange', syncLocation);
      window.removeEventListener('popstate', syncLocation);
    };
  }, [cattleList, otherLivestock]);

  const clearDeepLink = () => {
    setDeepLinkedTarget(null);
    if (typeof window !== 'undefined') {
      const hasAnimalParam = new URLSearchParams(window.location.search).has('animal');
      const hasAnimalHash = /^#?OA-/i.test(window.location.hash);
      if (hasAnimalParam || hasAnimalHash) {
        const cleanPage = currentPage === 'admin' ? 'home' : currentPage;
        window.history.replaceState(null, '', `/#${cleanPage}`);
      }
    }
  };

  const handleOpenAnimalDeepLink = (tag: string) => {
    const match = findAnimalByTag(tag, cattleList, otherLivestock);
    if (!match) return;
    const normalizedTag = match.animal.tag || match.animal.tagId;
    setCurrentPage(match.kind);
    setDeepLinkedTarget({ kind: match.kind, tag: normalizedTag });
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/?animal=${encodeURIComponent(stripTagHash(normalizedTag))}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigate = (pageId: PageId) => {
    setDeepLinkedTarget(null);
    setCurrentPage(pageId);
    if (typeof window !== 'undefined') {
      if (pageId === 'admin') {
        if (window.location.pathname !== '/admin') {
          window.history.pushState(null, '', '/admin');
        }
      } else {
        const targetUrl = `/#${pageId}`;
        if (
          window.location.pathname === '/admin' ||
          window.location.search ||
          window.location.hash !== `#${pageId}`
        ) {
          window.history.pushState(null, '', targetUrl);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (currentPage === 'admin') {
    return isAdminAuthenticated ? (
      <AdminDashboard onBackToSite={() => handleNavigate('home')} />
    ) : (
      <AdminLogin onBackToSite={() => handleNavigate('home')} />
    );
  }

  const announcementMessage =
    siteConfig?.announcementEnabled && siteConfig?.announcementText?.[language]
      ? siteConfig.announcementText[language]
      : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111827]">
      {announcementMessage && (
        <div
          id="live-announcement-bar"
          role="region"
          aria-label="Announcement"
          className="bg-[#062C1E] text-emerald-50 border-b border-emerald-950/40 overflow-hidden py-2 text-[13.5px] font-medium tracking-normal relative"
        >
          <div className="animate-marquee whitespace-nowrap flex items-center">
            <span className="mx-10 inline-flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] shrink-0" aria-hidden="true" />
              <span>{announcementMessage}</span>
            </span>
            <span className="mx-10 inline-flex items-center gap-2.5" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] shrink-0" />
              <span>{announcementMessage}</span>
            </span>
            <span className="mx-10 inline-flex items-center gap-2.5" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] shrink-0" />
              <span>{announcementMessage}</span>
            </span>
          </div>
        </div>
      )}
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />
      {currentPage === 'home' && (
        <HomePage onNavigate={handleNavigate} onOpenAnimalDeepLink={handleOpenAnimalDeepLink} />
      )}
      {currentPage === 'cattle' && (
        <CattlePage
          deepLinkedTag={deepLinkedTarget?.kind === 'cattle' ? deepLinkedTarget.tag : null}
          onClearDeepLink={clearDeepLink}
        />
      )}
      {currentPage === 'livestock' && (
        <OtherLivestockPage
          deepLinkedTag={deepLinkedTarget?.kind === 'livestock' ? deepLinkedTarget.tag : null}
          onClearDeepLink={clearDeepLink}
        />
      )}
      {currentPage === 'calculator' && <CalculatorPage />}
      {currentPage === 'about' && <AboutContactPage />}
      <QuickChatBookingWidget
        onNavigate={handleNavigate}
        onOpenAnimalDeepLink={handleOpenAnimalDeepLink}
      />
      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </LanguageProvider>
  );
}
