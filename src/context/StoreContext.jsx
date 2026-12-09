import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ADMIN_CREDENTIALS,
  ADMIN_SESSION_STORAGE_KEY,
  INITIAL_CONTEST_CONFIG,
  INITIAL_CONTEST_ENTRIES,
  INITIAL_INQUIRIES,
  INITIAL_SITE_CONFIG,
  STORE_STORAGE_KEY,
  getInitialCattleCatalog,
  getInitialOtherLivestockCatalog,
  getNextCattleStatus,
  getNextLivestockStatus,
  normalizeCattleRecord,
  normalizeContestConfig,
  normalizeContestEntry,
  normalizeInquiryStatus,
  normalizeLivestockRecord,
  normalizeLivestockStatus,
  normalizeSiteConfig,
} from './storeHelpers';

export const INITIAL_CATTLE_LIST = getInitialCattleCatalog();
export const INITIAL_OTHER_LIVESTOCK = getInitialOtherLivestockCatalog();
export { INITIAL_INQUIRIES, INITIAL_SITE_CONFIG, INITIAL_CONTEST_CONFIG, INITIAL_CONTEST_ENTRIES };

const StoreContext = createContext(null);

function loadPersistedStore() {
  try {
    if (typeof window === 'undefined') {
      return {
        cattleList: INITIAL_CATTLE_LIST,
        otherLivestock: INITIAL_OTHER_LIVESTOCK,
        inquiries: INITIAL_INQUIRIES,
        siteConfig: INITIAL_SITE_CONFIG,
        contestConfig: INITIAL_CONTEST_CONFIG,
        contestEntries: INITIAL_CONTEST_ENTRIES,
      };
    }

    const raw = window.localStorage.getItem(STORE_STORAGE_KEY);
    if (!raw) {
      return {
        cattleList: INITIAL_CATTLE_LIST,
        otherLivestock: INITIAL_OTHER_LIVESTOCK,
        inquiries: INITIAL_INQUIRIES,
        siteConfig: INITIAL_SITE_CONFIG,
        contestConfig: INITIAL_CONTEST_CONFIG,
        contestEntries: INITIAL_CONTEST_ENTRIES,
      };
    }

    const parsed = JSON.parse(raw);
    return {
      cattleList:
        Array.isArray(parsed?.cattleList) && parsed.cattleList.length > 0
          ? parsed.cattleList.map((item) => normalizeCattleRecord(item))
          : INITIAL_CATTLE_LIST,
      otherLivestock:
        Array.isArray(parsed?.otherLivestock) && parsed.otherLivestock.length > 0
          ? parsed.otherLivestock.map((item) => normalizeLivestockRecord(item))
          : INITIAL_OTHER_LIVESTOCK,
      inquiries: Array.isArray(parsed?.inquiries)
        ? parsed.inquiries.map((inq) => ({
            ...inq,
            status: normalizeInquiryStatus(inq.status),
          }))
        : INITIAL_INQUIRIES,
      siteConfig: parsed?.siteConfig
        ? normalizeSiteConfig(INITIAL_SITE_CONFIG, parsed.siteConfig)
        : INITIAL_SITE_CONFIG,
      contestConfig: parsed?.contestConfig
        ? normalizeContestConfig(INITIAL_CONTEST_CONFIG, parsed.contestConfig)
        : INITIAL_CONTEST_CONFIG,
      contestEntries: Array.isArray(parsed?.contestEntries)
        ? parsed.contestEntries.map((entry) => normalizeContestEntry(entry))
        : INITIAL_CONTEST_ENTRIES,
    };
  } catch {
    return {
      cattleList: INITIAL_CATTLE_LIST,
      otherLivestock: INITIAL_OTHER_LIVESTOCK,
      inquiries: INITIAL_INQUIRIES,
      siteConfig: INITIAL_SITE_CONFIG,
      contestConfig: INITIAL_CONTEST_CONFIG,
      contestEntries: INITIAL_CONTEST_ENTRIES,
    };
  }
}

function loadAdminSession() {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(ADMIN_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.authenticated && parsed?.email) {
      return parsed.email;
    }
    return null;
  } catch {
    return null;
  }
}

export function StoreProvider({ children }) {
  const initialData = useMemo(() => loadPersistedStore(), []);
  const [cattleList, setCattleList] = useState(initialData.cattleList);
  const [otherLivestock, setOtherLivestock] = useState(initialData.otherLivestock);
  const [inquiries, setInquiries] = useState(initialData.inquiries);
  const [siteConfig, setSiteConfig] = useState(initialData.siteConfig);
  const [contestConfig, setContestConfig] = useState(initialData.contestConfig);
  const [contestEntries, setContestEntries] = useState(initialData.contestEntries);
  const [adminEmail, setAdminEmail] = useState(() => loadAdminSession());

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORE_STORAGE_KEY,
        JSON.stringify({
          cattleList,
          otherLivestock,
          inquiries,
          siteConfig,
          contestConfig,
          contestEntries,
        })
      );
    } catch {
      // Ignore storage quota or sandbox errors cleanly.
    }
  }, [cattleList, otherLivestock, inquiries, siteConfig, contestConfig, contestEntries]);

  const loginAdmin = (email, password) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    if (
      cleanEmail === ADMIN_CREDENTIALS.email.toLowerCase() &&
      cleanPassword === ADMIN_CREDENTIALS.password
    ) {
      setAdminEmail(ADMIN_CREDENTIALS.email);
      try {
        window.localStorage.setItem(
          ADMIN_SESSION_STORAGE_KEY,
          JSON.stringify({ authenticated: true, email: ADMIN_CREDENTIALS.email })
        );
      } catch {
        // Ignore storage errors cleanly.
      }
      return { ok: true };
    }
    return { ok: false, error: 'invalid_credentials' };
  };

  const logoutAdmin = () => {
    setAdminEmail(null);
    try {
      window.localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors cleanly.
    }
  };

  const addCattle = (newCattle) => {
    const normalized = normalizeCattleRecord(newCattle);
    setCattleList((prev) => [normalized, ...prev]);
    return normalized;
  };

  const updateCattle = (id, updates) => {
    setCattleList((prev) =>
      prev.map((item) => (item.id === id ? normalizeCattleRecord({ ...item, ...updates }) : item))
    );
  };

  const deleteCattle = (id) => {
    setCattleList((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleCattleStatus = (id, explicitStatus) => {
    setCattleList((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const currentStatus = item.status || (item.available ? 'available' : 'booked');
        const nextStatus =
          explicitStatus === 'available' ||
          explicitStatus === 'booked' ||
          explicitStatus === 'sold'
            ? explicitStatus
            : getNextCattleStatus(currentStatus);
        return {
          ...item,
          status: nextStatus,
          available: nextStatus === 'available',
        };
      })
    );
  };

  const addLivestock = (newLivestock) => {
    const normalized = normalizeLivestockRecord(newLivestock);
    setOtherLivestock((prev) => [normalized, ...prev]);
    return normalized;
  };

  const updateLivestock = (id, updates) => {
    setOtherLivestock((prev) =>
      prev.map((item) => (item.id === id ? normalizeLivestockRecord({ ...item, ...updates }) : item))
    );
  };

  const deleteLivestock = (id) => {
    setOtherLivestock((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleLivestockStatus = (id, explicitStatus) => {
    setOtherLivestock((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStatus = explicitStatus
          ? normalizeLivestockStatus(explicitStatus)
          : getNextLivestockStatus(item.status);
        return {
          ...item,
          status: nextStatus,
          statusKey: nextStatus.toLowerCase(),
          available: nextStatus === 'Available',
        };
      })
    );
  };

  const updateSiteConfig = (updates) => {
    setSiteConfig((prev) => normalizeSiteConfig(prev, updates));
  };

  const updateContestConfig = (updates) => {
    setContestConfig((prev) => normalizeContestConfig(prev, updates));
  };

  const submitContestGuess = (entry) => {
    const normalized = normalizeContestEntry({
      ...entry,
      animalTag: entry?.animalTag || contestConfig.featuredAnimalTag,
    });
    setContestEntries((prev) => [normalized, ...prev]);
    return normalized;
  };

  const deleteContestEntry = (id) => {
    setContestEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const addInquiry = (newInquiry) => {
    const record = {
      id: newInquiry.id || `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: newInquiry.type || 'cattle',
      customerName: newInquiry.customerName || 'Guest Customer',
      customerPhone: newInquiry.customerPhone || '—',
      subject: newInquiry.subject || {
        bn: 'ওয়েবসাইট জিজ্ঞাসা',
        en: 'Website Inquiry',
      },
      message: newInquiry.message || '',
      channel: newInquiry.channel || 'whatsapp',
      status: normalizeInquiryStatus(newInquiry.status || 'new'),
      createdAt: newInquiry.createdAt || new Date().toISOString(),
    };
    setInquiries((prev) => [record, ...prev]);
    return record;
  };

  const updateInquiryStatus = (id, nextStatus) => {
    setInquiries((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const order = ['new', 'contacted', 'confirmed'];
        const normalizedNext = nextStatus ? normalizeInquiryStatus(nextStatus) : null;
        const resolved =
          normalizedNext && order.includes(normalizedNext)
            ? normalizedNext
            : order[(order.indexOf(normalizeInquiryStatus(item.status)) + 1) % order.length];
        return { ...item, status: resolved };
      })
    );
  };

  const deleteInquiry = (id) => {
    setInquiries((prev) => prev.filter((item) => item.id !== id));
  };

  const resetStoreData = () => {
    const freshCattle = getInitialCattleCatalog();
    const freshLivestock = getInitialOtherLivestockCatalog();
    setCattleList(freshCattle);
    setOtherLivestock(freshLivestock);
    setInquiries(INITIAL_INQUIRIES);
    setSiteConfig(INITIAL_SITE_CONFIG);
    setContestConfig(INITIAL_CONTEST_CONFIG);
    setContestEntries(INITIAL_CONTEST_ENTRIES);
    try {
      window.localStorage.setItem(
        STORE_STORAGE_KEY,
        JSON.stringify({
          cattleList: freshCattle,
          otherLivestock: freshLivestock,
          inquiries: INITIAL_INQUIRIES,
          siteConfig: INITIAL_SITE_CONFIG,
          contestConfig: INITIAL_CONTEST_CONFIG,
          contestEntries: INITIAL_CONTEST_ENTRIES,
        })
      );
    } catch {
      // Ignore storage errors cleanly.
    }
  };

  const value = useMemo(
    () => ({
      cattleList,
      otherLivestock,
      inquiries,
      siteConfig,
      contestConfig,
      contestEntries,
      isAdminAuthenticated: Boolean(adminEmail),
      adminEmail,
      loginAdmin,
      logoutAdmin,
      addCattle,
      updateCattle,
      deleteCattle,
      toggleCattleStatus,
      toggleCattleAvailability: toggleCattleStatus,
      addLivestock,
      updateLivestock,
      deleteLivestock,
      toggleLivestockStatus,
      updateSiteConfig,
      updateContestConfig,
      submitContestGuess,
      deleteContestEntry,
      addInquiry,
      updateInquiryStatus,
      deleteInquiry,
      resetStoreData,
    }),
    [cattleList, otherLivestock, inquiries, siteConfig, contestConfig, contestEntries, adminEmail]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/**
 * @returns {{
 *   cattleList: typeof INITIAL_CATTLE_LIST;
 *   otherLivestock: typeof INITIAL_OTHER_LIVESTOCK;
 *   inquiries: typeof INITIAL_INQUIRIES;
 *   siteConfig: typeof INITIAL_SITE_CONFIG;
 *   contestConfig: typeof INITIAL_CONTEST_CONFIG;
 *   contestEntries: typeof INITIAL_CONTEST_ENTRIES;
 *   isAdminAuthenticated: boolean;
 *   adminEmail: string | null;
 *   loginAdmin: (email: string, password: string) => { ok: boolean; error?: string };
 *   logoutAdmin: () => void;
 *   addCattle: (newCattle: any) => any;
 *   updateCattle: (id: string, updates: any) => void;
 *   deleteCattle: (id: string) => void;
 *   toggleCattleStatus: (id: string, explicitStatus?: 'available' | 'booked' | 'sold') => void;
 *   toggleCattleAvailability: (id: string, explicitStatus?: 'available' | 'booked' | 'sold') => void;
 *   addLivestock: (newLivestock: any) => any;
 *   updateLivestock: (id: string, updates: any) => void;
 *   deleteLivestock: (id: string) => void;
 *   toggleLivestockStatus: (id: string, explicitStatus?: 'Available' | 'Booked' | 'Sold') => void;
 *   updateSiteConfig: (updates: any) => void;
 *   updateContestConfig: (updates: any) => void;
 *   submitContestGuess: (entry: any) => any;
 *   deleteContestEntry: (id: string) => void;
 *   addInquiry: (newInquiry: any) => any;
 *   updateInquiryStatus: (id: string, nextStatus?: 'new' | 'contacted' | 'confirmed') => void;
 *   deleteInquiry: (id: string) => void;
 *   resetStoreData: () => void;
 * }}
 */
export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside a StoreProvider');
  }
  return ctx;
}
