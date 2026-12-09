import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Edit3,
  ExternalLink,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  Tag,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { LIVESTOCK_CATEGORY_META } from '../../data/farmData';
import { formatLocalizedNumber, formatPrice, formatWeight } from '../../utils/formatters';
import { buildWhatsAppLink } from '../../utils/farmFilters';
import { findAnimalByTag, sortContestLeaderboard } from '../../utils/viralContestHelpers';
import SafeImage from '../common/SafeImage';
import QrTagModal from '../features/QrTagModal';

const CATTLE_IMAGE_PRESETS = [
  { label: 'Deshi Bull', url: '/src/assets/images/bull_deshi_1796581241632.jpg' },
  { label: 'Sahiwal Bull', url: '/src/assets/images/bull_sahiwal_1796581240062.jpg' },
  { label: 'Friesian Bull', url: '/src/assets/images/bull_friesian_1796581241322.jpg' },
  {
    label: 'Ohee Royal Sahiwal (Farm Photo)',
    url: '/assets/aistudio/Gemini_Generated_Image_se1v77se1v77se1v__1__66aba22f.jpeg',
  },
  {
    label: 'Ohee Friesian Giant (Farm Photo)',
    url: '/assets/aistudio/Gemini_Generated_Image_se1v77se1v77se1v_320be116.jpeg',
  },
  {
    label: 'Ohee Maharaj Friesian (Farm Photo)',
    url: '/assets/aistudio/Gemini_Generated_Image_se1v77se1v77se1v__3__2af447ea.jpeg',
  },
  {
    label: 'Ohee Friesian-Deshi Cross (Shed Photo)',
    url: '/assets/aistudio/Gemini_Generated_Image_se1v77se1v77se1v__2__d44fca4e.jpeg',
  },
];

const LIVESTOCK_IMAGE_PRESETS = Object.entries(LIVESTOCK_CATEGORY_META).map(([key, meta]) => ({
  key,
  label: meta.en,
  url: meta.image,
}));

const LIVESTOCK_DEFAULT_IMAGE_URLS = new Set(LIVESTOCK_IMAGE_PRESETS.map((p) => p.url));

const LIVESTOCK_BREED_DEFAULTS = {
  goat: { bn: 'ব্ল্যাক বেঙ্গল', en: 'Black Bengal', weight: '32', price: '34000' },
  dumba: { bn: 'তুর্কি দুম্বা', en: 'Turkish Dumba', weight: '78', price: '175000' },
  buffalo: { bn: 'মুররাহ ক্রস', en: 'Murrah Cross', weight: '510', price: '280000' },
  camel: { bn: 'রাজস্থানী উট', en: 'Rajasthani Camel', weight: '660', price: '1380000' },
  garol: { bn: 'মেহেরপুরি গাড়ল', en: 'Meherpur Garol', weight: '68', price: '70000' },
};

const BREED_LABEL_MAP = {
  deshi: { bn: 'দেশি', en: 'Deshi' },
  sahiwal: { bn: 'শাহীওয়াল', en: 'Sahiwal' },
  friesian: { bn: 'হোলস্টেইন ফ্রিজিয়ান', en: 'Holstein Friesian' },
  cross: { bn: 'ক্রস', en: 'Cross' },
};

function buildReplyWhatsappHref(inquiry, fallbackWhatsappNumber, language) {
  const digits = String(inquiry.customerPhone || '').replace(/[^\d]/g, '');
  let targetNumber = String(fallbackWhatsappNumber || '8801727507778').replace(/[^\d]/g, '');
  if (digits.length === 11 && digits.startsWith('01')) {
    targetNumber = `88${digits}`;
  } else if (digits.length >= 12) {
    targetNumber = digits;
  }

  const subjectText = inquiry.subject?.[language] || inquiry.subject?.en || '';
  const greeting =
    language === 'bn'
      ? `আসসালামু আলাইকুম ${inquiry.customerName || ''}, ওহি অ্যাগ্রো থেকে আপনার "${subjectText}" অনুরোধের বিষয়ে যোগাযোগ করছি।`
      : `Assalamu Alaikum ${inquiry.customerName || ''}, following up from Ohee Agro regarding your inquiry: "${subjectText}".`;

  return buildWhatsAppLink(greeting, targetNumber);
}

export default function AdminDashboard({ onBackToSite }) {
  const { language, setLanguage, t } = useLanguage();
  const {
    cattleList,
    otherLivestock,
    inquiries,
    siteConfig,
    contestConfig,
    contestEntries,
    adminEmail,
    logoutAdmin,
    addCattle,
    updateCattle,
    deleteCattle,
    toggleCattleStatus,
    addLivestock,
    updateLivestock,
    deleteLivestock,
    toggleLivestockStatus,
    updateSiteConfig,
    updateContestConfig,
    deleteContestEntry,
    updateInquiryStatus,
    deleteInquiry,
    resetStoreData,
  } = useStore();

  const copy = t.adminDashboard;

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resetToast, setResetToast] = useState(false);
  const [qrModalAnimal, setQrModalAnimal] = useState(null);

  // Cattle Tab State
  const [cattleSearch, setCattleSearch] = useState('');
  const [cattleStatusFilter, setCattleStatusFilter] = useState('all');
  const [confirmDeleteCattleId, setConfirmDeleteCattleId] = useState(null);
  const [cattleModalOpen, setCattleModalOpen] = useState(false);
  const [editingCattleId, setEditingCattleId] = useState(null);
  const [cattleFormError, setCattleFormError] = useState(false);
  const [cattleForm, setCattleForm] = useState({
    tag: '',
    breedKey: 'deshi',
    name_bn: '',
    name_en: '',
    breed_bn: BREED_LABEL_MAP.deshi.bn,
    breed_en: BREED_LABEL_MAP.deshi.en,
    liveWeightKg: '',
    priceBdt: '',
    teeth_bn: '২ দাঁত (২.৫ বছর)',
    teeth_en: '2 Teeth (2.5 yrs)',
    color_bn: 'লাল-বাদামি',
    color_en: 'Chestnut Brown',
    status: 'available',
    image: CATTLE_IMAGE_PRESETS[0].url,
    feedingHistory_bn: '',
    feedingHistory_en: '',
    vaccinationStatus_bn: '',
    vaccinationStatus_en: '',
  });

  // Other Livestock Tab State
  const [livestockSearch, setLivestockSearch] = useState('');
  const [livestockCategoryFilter, setLivestockCategoryFilter] = useState('all');
  const [livestockStatusFilter, setLivestockStatusFilter] = useState('all');
  const [confirmDeleteLivestockId, setConfirmDeleteLivestockId] = useState(null);
  const [livestockModalOpen, setLivestockModalOpen] = useState(false);
  const [editingLivestockId, setEditingLivestockId] = useState(null);
  const [livestockFormError, setLivestockFormError] = useState(false);
  const [livestockForm, setLivestockForm] = useState({
    tagId: '',
    category: 'goat',
    name_bn: '',
    name_en: '',
    breed_bn: LIVESTOCK_BREED_DEFAULTS.goat.bn,
    breed_en: LIVESTOCK_BREED_DEFAULTS.goat.en,
    liveWeightKg: LIVESTOCK_BREED_DEFAULTS.goat.weight,
    priceBDT: LIVESTOCK_BREED_DEFAULTS.goat.price,
    teeth_bn: '২ দাঁত (২ বছর)',
    teeth_en: '2 Teeth (2 yrs)',
    color_bn: 'কুচকুচে কালো',
    color_en: 'Jet Black',
    status: 'Available',
    image: LIVESTOCK_CATEGORY_META.goat.image,
    healthNote_bn: '',
    healthNote_en: '',
  });

  // Inquiries Tab State
  const [inquiryFilter, setInquiryFilter] = useState('all');

  // Settings Tab State
  const [settingsForm, setSettingsForm] = useState({
    facebookUrl: siteConfig.facebookUrl,
    whatsappNumber: siteConfig.whatsappNumber,
    phone: siteConfig.phone,
    phoneBn: siteConfig.phoneBn || siteConfig.phone,
    farmAddress_bn: siteConfig.farmAddress?.bn || '',
    farmAddress_en: siteConfig.farmAddress?.en || '',
    announcementEnabled: siteConfig.announcementEnabled !== false,
    announcementText_bn: siteConfig.announcementText?.bn || '',
    announcementText_en: siteConfig.announcementText?.en || '',
    heroTitle_bn: siteConfig.heroTitle?.bn || '',
    heroTitle_en: siteConfig.heroTitle?.en || '',
  });
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Contest Tab State
  const [contestForm, setContestForm] = useState({
    isActive: contestConfig?.isActive !== false,
    featuredAnimalTag: contestConfig?.featuredAnimalTag || '#OA-L207',
    hideExactWeight: contestConfig?.hideExactWeight !== false,
    prizeTitle_bn: contestConfig?.prizeTitle?.bn || '',
    prizeTitle_en: contestConfig?.prizeTitle?.en || '',
    deadline: String(contestConfig?.deadline || '2026-12-20T23:59').slice(0, 16),
    facebookPostUrl: contestConfig?.facebookPostUrl || siteConfig.facebookUrl,
  });
  const [contestSaved, setContestSaved] = useState(false);

  useEffect(() => {
    setContestForm({
      isActive: contestConfig?.isActive !== false,
      featuredAnimalTag: contestConfig?.featuredAnimalTag || '#OA-L207',
      hideExactWeight: contestConfig?.hideExactWeight !== false,
      prizeTitle_bn: contestConfig?.prizeTitle?.bn || '',
      prizeTitle_en: contestConfig?.prizeTitle?.en || '',
      deadline: String(contestConfig?.deadline || '2026-12-20T23:59').slice(0, 16),
      facebookPostUrl: contestConfig?.facebookPostUrl || siteConfig.facebookUrl,
    });
  }, [contestConfig, siteConfig.facebookUrl]);

  useEffect(() => {
    setSettingsForm({
      facebookUrl: siteConfig.facebookUrl,
      whatsappNumber: siteConfig.whatsappNumber,
      phone: siteConfig.phone,
      phoneBn: siteConfig.phoneBn || siteConfig.phone,
      farmAddress_bn: siteConfig.farmAddress?.bn || '',
      farmAddress_en: siteConfig.farmAddress?.en || '',
      announcementEnabled: siteConfig.announcementEnabled !== false,
      announcementText_bn: siteConfig.announcementText?.bn || '',
      announcementText_en: siteConfig.announcementText?.en || '',
      heroTitle_bn: siteConfig.heroTitle?.bn || '',
      heroTitle_en: siteConfig.heroTitle?.en || '',
    });
  }, [siteConfig]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setCattleModalOpen(false);
        setLivestockModalOpen(false);
        setQrModalAnimal(null);
        setSidebarOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // Derived Analytics
  const availableBullsCount = useMemo(
    () => cattleList.filter((c) => (c.status || (c.available ? 'available' : 'booked')) === 'available').length,
    [cattleList]
  );
  const bookedOrSoldCount = cattleList.length - availableBullsCount;
  const newInquiriesCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new').length,
    [inquiries]
  );

  // Filtered Cattle
  const filteredCattle = useMemo(() => {
    const q = cattleSearch.trim().toLowerCase();
    return cattleList.filter((item) => {
      const status = item.status || (item.available ? 'available' : 'booked');
      if (cattleStatusFilter !== 'all' && status !== cattleStatusFilter) {
        return false;
      }
      if (!q) return true;
      return [item.tag, item.name?.bn, item.name?.en, item.breed?.bn, item.breed?.en]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [cattleList, cattleSearch, cattleStatusFilter]);

  // Filtered Other Livestock
  const filteredLivestock = useMemo(() => {
    const q = livestockSearch.trim().toLowerCase();
    return otherLivestock.filter((item) => {
      if (livestockCategoryFilter !== 'all' && item.category !== livestockCategoryFilter) {
        return false;
      }
      if (livestockStatusFilter !== 'all' && item.status !== livestockStatusFilter) {
        return false;
      }
      if (!q) return true;
      return [
        item.tagId,
        item.name?.bn,
        item.name?.en,
        item.breed?.bn,
        item.breed?.en,
        item.categoryLabel?.bn,
        item.categoryLabel?.en,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [otherLivestock, livestockSearch, livestockCategoryFilter, livestockStatusFilter]);

  // Filtered Inquiries
  const filteredInquiries = useMemo(() => {
    if (inquiryFilter === 'all') return inquiries;
    return inquiries.filter((inq) => inq.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

  const handleResetDemo = () => {
    resetStoreData();
    setResetToast(true);
    setTimeout(() => setResetToast(false), 3500);
  };

  // Cattle Modal Helpers
  const openAddCattleModal = () => {
    setEditingCattleId(null);
    setCattleFormError(false);
    setCattleForm({
      tag: `#OA-${101 + cattleList.length}`,
      breedKey: 'deshi',
      name_bn: '',
      name_en: '',
      breed_bn: BREED_LABEL_MAP.deshi.bn,
      breed_en: BREED_LABEL_MAP.deshi.en,
      liveWeightKg: '320',
      priceBdt: '185000',
      teeth_bn: '২ দাঁত (২.৫ বছর)',
      teeth_en: '2 Teeth (2.5 yrs)',
      color_bn: 'গাঢ় বাদামি',
      color_en: 'Deep Chestnut',
      status: 'available',
      image: CATTLE_IMAGE_PRESETS[0].url,
      feedingHistory_bn: 'নিজস্ব খামারের নেপিয়ার ঘাস ও প্রাকৃতিক দানাদার খাদ্যে লালিত।',
      feedingHistory_en: 'Fed homegrown Napier grass and balanced natural grain mix.',
      vaccinationStatus_bn: 'সকল ভ্যাকসিন সম্পন্ন ও ভেট সনদপ্রাপ্ত।',
      vaccinationStatus_en: 'All vaccines complete and farm-vet certified.',
    });
    setCattleModalOpen(true);
  };

  const openEditCattleModal = (cattle) => {
    setEditingCattleId(cattle.id);
    setCattleFormError(false);
    setCattleForm({
      tag: cattle.tag,
      breedKey: cattle.breedKey || 'deshi',
      name_bn: cattle.name?.bn || '',
      name_en: cattle.name?.en || '',
      breed_bn: cattle.breed?.bn || '',
      breed_en: cattle.breed?.en || '',
      liveWeightKg: String(cattle.liveWeightKg || ''),
      priceBdt: String(cattle.priceBdt || ''),
      teeth_bn: cattle.teeth?.bn || '',
      teeth_en: cattle.teeth?.en || '',
      color_bn: cattle.color?.bn || '',
      color_en: cattle.color?.en || '',
      status: cattle.status || (cattle.available ? 'available' : 'booked'),
      image: cattle.image || CATTLE_IMAGE_PRESETS[0].url,
      feedingHistory_bn: cattle.feedingHistory?.bn || '',
      feedingHistory_en: cattle.feedingHistory?.en || '',
      vaccinationStatus_bn: cattle.vaccinationStatus?.bn || '',
      vaccinationStatus_en: cattle.vaccinationStatus?.en || '',
    });
    setCattleModalOpen(true);
  };

  const handleSaveCattle = (e) => {
    e.preventDefault();
    if (
      !cattleForm.tag.trim() ||
      !cattleForm.name_bn.trim() ||
      !cattleForm.name_en.trim() ||
      !(Number(cattleForm.liveWeightKg) > 0) ||
      !(Number(cattleForm.priceBdt) > 0)
    ) {
      setCattleFormError(true);
      return;
    }

    const payload = {
      tag: cattleForm.tag.trim().startsWith('#')
        ? cattleForm.tag.trim()
        : `#${cattleForm.tag.trim()}`,
      rawTag: cattleForm.tag.trim().replace(/^#/, ''),
      breedKey: cattleForm.breedKey,
      name_bn: cattleForm.name_bn.trim(),
      name_en: cattleForm.name_en.trim(),
      breed_bn: cattleForm.breed_bn.trim() || BREED_LABEL_MAP[cattleForm.breedKey]?.bn || 'দেশি',
      breed_en: cattleForm.breed_en.trim() || BREED_LABEL_MAP[cattleForm.breedKey]?.en || 'Deshi',
      liveWeightKg: Number(cattleForm.liveWeightKg),
      priceBdt: Number(cattleForm.priceBdt),
      teeth_bn: cattleForm.teeth_bn.trim(),
      teeth_en: cattleForm.teeth_en.trim(),
      color_bn: cattleForm.color_bn.trim(),
      color_en: cattleForm.color_en.trim(),
      status: cattleForm.status,
      image: cattleForm.image.trim() || CATTLE_IMAGE_PRESETS[0].url,
      feedNote_bn: cattleForm.feedingHistory_bn.trim().slice(0, 72) || 'প্রাকৃতিক খাদ্যে লালিত',
      feedNote_en: cattleForm.feedingHistory_en.trim().slice(0, 72) || 'Raised on natural farm fodder',
      feedingHistory_bn: cattleForm.feedingHistory_bn.trim(),
      feedingHistory_en: cattleForm.feedingHistory_en.trim(),
      vaccinationStatus_bn: cattleForm.vaccinationStatus_bn.trim(),
      vaccinationStatus_en: cattleForm.vaccinationStatus_en.trim(),
    };

    if (editingCattleId) {
      updateCattle(editingCattleId, payload);
    } else {
      addCattle(payload);
    }
    setCattleModalOpen(false);
  };

  // Other Livestock Modal Helpers
  const openAddLivestockModal = () => {
    setEditingLivestockId(null);
    setLivestockFormError(false);
    setLivestockForm({
      tagId: `#OA-L${201 + otherLivestock.length}`,
      category: 'goat',
      name_bn: '',
      name_en: '',
      breed_bn: LIVESTOCK_BREED_DEFAULTS.goat.bn,
      breed_en: LIVESTOCK_BREED_DEFAULTS.goat.en,
      liveWeightKg: LIVESTOCK_BREED_DEFAULTS.goat.weight,
      priceBDT: LIVESTOCK_BREED_DEFAULTS.goat.price,
      teeth_bn: '২ দাঁত (২ বছর)',
      teeth_en: '2 Teeth (2 yrs)',
      color_bn: 'কুচকুচে কালো',
      color_en: 'Jet Black',
      status: 'Available',
      image: LIVESTOCK_CATEGORY_META.goat.image,
      healthNote_bn: 'সবুজ ঘাস, কাঁঠাল পাতা ও সুষম দানাদার খাদ্যে লালিত; সম্পূর্ণ টিকা সম্পন্ন।',
      healthNote_en: 'Raised on pasture grass, leaves, and balanced grains; fully vaccinated.',
    });
    setLivestockModalOpen(true);
  };

  const openEditLivestockModal = (item) => {
    setEditingLivestockId(item.id);
    setLivestockFormError(false);
    setLivestockForm({
      tagId: item.tagId || item.tag || '',
      category: item.category || 'goat',
      name_bn: item.name?.bn || item.name_bn || '',
      name_en: item.name?.en || item.name_en || '',
      breed_bn: item.breed?.bn || item.breed_bn || '',
      breed_en: item.breed?.en || item.breed_en || '',
      liveWeightKg: String(item.liveWeightKg || ''),
      priceBDT: String(item.priceBDT || item.priceBdt || ''),
      teeth_bn: item.teeth?.bn || item.teeth_bn || '',
      teeth_en: item.teeth?.en || item.teeth_en || '',
      color_bn: item.color?.bn || item.color_bn || '',
      color_en: item.color?.en || item.color_en || '',
      status: item.status || 'Available',
      image: item.image || LIVESTOCK_CATEGORY_META[item.category]?.image || LIVESTOCK_CATEGORY_META.goat.image,
      healthNote_bn: item.healthNote?.bn || item.healthNote_bn || '',
      healthNote_en: item.healthNote?.en || item.healthNote_en || '',
    });
    setLivestockModalOpen(true);
  };

  const handleSaveLivestock = (e) => {
    e.preventDefault();
    if (
      !livestockForm.tagId.trim() ||
      !livestockForm.name_bn.trim() ||
      !livestockForm.name_en.trim() ||
      !(Number(livestockForm.liveWeightKg) > 0) ||
      !(Number(livestockForm.priceBDT) > 0)
    ) {
      setLivestockFormError(true);
      return;
    }

    const categoryMeta = LIVESTOCK_CATEGORY_META[livestockForm.category] || LIVESTOCK_CATEGORY_META.goat;
    const cleanTag = livestockForm.tagId.trim().startsWith('#')
      ? livestockForm.tagId.trim()
      : `#${livestockForm.tagId.trim()}`;

    const payload = {
      tagId: cleanTag,
      rawTag: cleanTag.replace(/^#/, ''),
      category: livestockForm.category,
      name_bn: livestockForm.name_bn.trim(),
      name_en: livestockForm.name_en.trim(),
      breed_bn: livestockForm.breed_bn.trim() || categoryMeta.bn,
      breed_en: livestockForm.breed_en.trim() || categoryMeta.en,
      liveWeightKg: Number(livestockForm.liveWeightKg),
      priceBDT: Number(livestockForm.priceBDT),
      teeth_bn: livestockForm.teeth_bn.trim() || '২ দাঁত (২ বছর)',
      teeth_en: livestockForm.teeth_en.trim() || '2 Teeth (2 yrs)',
      color_bn: livestockForm.color_bn.trim() || 'প্রাকৃতিক রঙ',
      color_en: livestockForm.color_en.trim() || 'Natural Coat',
      status: livestockForm.status,
      image: livestockForm.image.trim() || categoryMeta.image,
      healthNote_bn:
        livestockForm.healthNote_bn.trim() || 'সম্পূর্ণ ভ্যাকসিন সম্পন্ন ও ভেট সনদপ্রাপ্ত।',
      healthNote_en:
        livestockForm.healthNote_en.trim() || 'All recommended vaccinations complete and vet-certified.',
    };

    if (editingLivestockId) {
      updateLivestock(editingLivestockId, payload);
    } else {
      addLivestock(payload);
    }
    setLivestockModalOpen(false);
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    updateSiteConfig(settingsForm);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 4000);
  };

  const handleSaveContest = (e) => {
    e.preventDefault();
    updateContestConfig(contestForm);
    setContestSaved(true);
    setTimeout(() => setContestSaved(false), 4000);
  };

  const allContestAnimalOptions = useMemo(() => {
    const cattleOpts = cattleList.map((item) => ({
      tag: item.tag,
      label: `${item.tag} — ${item.name?.[language] || item.name?.en} (${formatWeight(
        item.liveWeightKg,
        language
      )})`,
      weight: item.liveWeightKg,
    }));
    const otherOpts = otherLivestock.map((item) => ({
      tag: item.tagId,
      label: `${item.tagId} — ${item.name?.[language] || item.name_en} (${formatWeight(
        item.liveWeightKg,
        language
      )})`,
      weight: item.liveWeightKg,
    }));
    return [...cattleOpts, ...otherOpts];
  }, [cattleList, otherLivestock, language]);

  const featuredContestAnimalMatch = useMemo(
    () => findAnimalByTag(contestForm.featuredAnimalTag, cattleList, otherLivestock),
    [contestForm.featuredAnimalTag, cattleList, otherLivestock]
  );

  const featuredActualWeightKg =
    Number(featuredContestAnimalMatch?.animal?.liveWeightKg) || 0;

  const sortedContestLeaderboard = useMemo(
    () => sortContestLeaderboard(contestEntries, featuredActualWeightKg),
    [contestEntries, featuredActualWeightKg]
  );

  const navTabs = [
    { id: 'overview', label: copy.tabs.overview, icon: LayoutDashboard, count: null },
    { id: 'cattle', label: copy.tabs.cattle, icon: Tag, count: cattleList.length },
    { id: 'livestock', label: copy.tabs.livestock, icon: Layers, count: otherLivestock.length },
    { id: 'inquiries', label: copy.tabs.inquiries, icon: MessageSquare, count: inquiries.length },
    { id: 'contest', label: copy.tabs.contest, icon: Trophy, count: contestEntries.length },
    { id: 'settings', label: copy.tabs.settings, icon: Settings, count: null },
  ];

  const getStatusBadgeClasses = (status) => {
    if (status === 'available' || status === 'confirmed') {
      return 'bg-[#1B4332]/12 text-[#1B4332] border-[#1B4332]/20';
    }
    if (status === 'booked' || status === 'contacted') {
      return 'bg-[#D4A373]/25 text-[#6B4A1E] border-[#D4A373]/45';
    }
    if (status === 'new') {
      return 'bg-[#1D4ED8]/10 text-[#1E40AF] border-[#1D4ED8]/25';
    }
    return 'bg-[#991B1B]/10 text-[#991B1B] border-[#991B1B]/20';
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#1B4332] text-[#FAF9F6]">
      <div className="px-5 py-6 border-b border-[#FAF9F6]/12 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-lg bg-[#FAF9F6]/10 text-[#D4A373] flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <span className="font-display-en text-lg font-bold tracking-tight block leading-none">
              {t.nav.brand}
            </span>
            <span className="text-[11px] text-[#D4A373] font-medium block mt-1">
              {copy.brandSubtitle}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label={copy.closeMenuLabel}
          className="lg:hidden p-1.5 rounded-lg text-[#FAF9F6]/75 hover:bg-[#FAF9F6]/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Admin sections" className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setSidebarOpen(false);
              }}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer text-left ${
                active
                  ? 'bg-[#D4A373] text-[#1B4332]'
                  : 'text-[#FAF9F6]/82 hover:bg-[#FAF9F6]/10 hover:text-[#FAF9F6]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </span>
              {tab.count !== null && (
                <span
                  className={`px-2 py-0.5 rounded-md text-xs tabular-nums shrink-0 ${
                    active ? 'bg-[#1B4332] text-[#FAF9F6]' : 'bg-[#FAF9F6]/12 text-[#D4A373]'
                  }`}
                >
                  {formatLocalizedNumber(tab.count, language)}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#FAF9F6]/12 space-y-2 text-xs">
        <p className="px-2 text-[#FAF9F6]/60 truncate font-display-en">{adminEmail}</p>
        <button
          type="button"
          onClick={onBackToSite}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-[#FAF9F6]/10 text-[#FAF9F6] font-semibold hover:bg-[#FAF9F6]/18 transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
          <span>{copy.viewLiveSite}</span>
        </button>
        <button
          type="button"
          onClick={handleResetDemo}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-[#FAF9F6]/18 text-[#FAF9F6]/85 font-semibold hover:bg-[#FAF9F6]/10 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
          <span>{copy.resetDemoBtn}</span>
        </button>
        <button
          type="button"
          onClick={logoutAdmin}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#FAF9F6]/75 hover:text-[#FAF9F6] hover:bg-[#FAF9F6]/10 font-semibold transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{copy.signOutBtn}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F2937] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-r border-[#1B4332]/12">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#0F271D]/60 backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={copy.brandSubtitle}
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full shadow-2xl"
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#1B4332]/12 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={copy.openMenuLabel}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#1B4332]/15 text-[#1B4332] hover:bg-[#1B4332]/5 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#1B4332] truncate">
              {navTabs.find((tab) => tab.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label={t.nav.languageAria}
              className="inline-flex items-center p-1 rounded-lg bg-[#1B4332]/8 border border-[#1B4332]/15"
            >
              <button
                type="button"
                onClick={() => setLanguage('bn')}
                aria-pressed={language === 'bn'}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  language === 'bn'
                    ? 'bg-[#1B4332] text-[#FAF9F6]'
                    : 'text-[#1F2937]/75 hover:text-[#1B4332]'
                }`}
              >
                {t.nav.languageShortBn}
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`px-2.5 py-1 text-xs font-display-en font-bold rounded-md transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#1B4332] text-[#FAF9F6]'
                    : 'text-[#1F2937]/75 hover:text-[#1B4332]'
                }`}
              >
                {t.nav.languageShortEn}
              </button>
            </div>

            <button
              type="button"
              onClick={onBackToSite}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1B4332]/20 text-xs font-semibold text-[#1B4332] hover:bg-[#1B4332]/5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.viewLiveSite}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {resetToast && (
            <div className="flex items-center gap-2 rounded-xl bg-[#1B4332] text-[#FAF9F6] px-4 py-3 text-xs sm:text-sm font-medium shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-[#D4A373] shrink-0" aria-hidden="true" />
              <span>{copy.resetDoneToast}</span>
            </div>
          )}

          {/* TAB 1: OVERVIEW & ANALYTICS */}
          {activeTab === 'overview' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1B4332]">{copy.overview.title}</h2>
                <p className="text-xs sm:text-sm text-[#1F2937]/70 mt-1">{copy.overview.subtitle}</p>
              </div>

              {/* 5 Summary KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {[
                  { label: copy.overview.kpis.totalCattle, value: cattleList.length, accent: false },
                  { label: copy.overview.kpis.availableBulls, value: availableBullsCount, accent: true },
                  { label: copy.overview.kpis.bookedSoldBulls, value: bookedOrSoldCount, accent: false },
                  { label: copy.overview.kpis.totalOtherLivestock, value: otherLivestock.length, accent: false },
                  { label: copy.overview.kpis.newInquiries, value: newInquiriesCount, accent: true },
                ].map((kpi, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border p-5 ${
                      kpi.accent
                        ? 'bg-[#1B4332] text-[#FAF9F6] border-[#1B4332]'
                        : 'bg-white text-[#1B4332] border-[#1B4332]/12'
                    }`}
                  >
                    <span
                      className={`text-xs font-medium block ${
                        kpi.accent ? 'text-[#D4A373]' : 'text-[#1F2937]/65'
                      }`}
                    >
                      {kpi.label}
                    </span>
                    <span className="text-2xl sm:text-3xl font-bold tabular-nums block mt-2">
                      {formatLocalizedNumber(kpi.value, language)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Recent Inquiries Quick-Action Table */}
              <div className="bg-white rounded-xl border border-[#1B4332]/12 overflow-hidden">
                <div className="px-5 py-4 border-b border-[#1B4332]/10 flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-[#1B4332]">{copy.overview.recentTitle}</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inquiries')}
                    className="text-xs font-bold text-[#9C6B3B] hover:text-[#1B4332] underline cursor-pointer"
                  >
                    {copy.overview.viewAllInquiries}
                  </button>
                </div>

                {inquiries.length === 0 ? (
                  <p className="p-6 text-sm text-[#1F2937]/65 text-center">{copy.overview.emptyRecent}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="bg-[#FAF9F6] text-[#1F2937]/70 border-b border-[#1B4332]/10">
                        <tr>
                          <th className="py-3 px-4 font-semibold">{copy.overview.tableCols.customer}</th>
                          <th className="py-3 px-4 font-semibold">{copy.overview.tableCols.inquiry}</th>
                          <th className="py-3 px-4 font-semibold">{copy.overview.tableCols.status}</th>
                          <th className="py-3 px-4 font-semibold text-right">{copy.overview.tableCols.action}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B4332]/10">
                        {inquiries.slice(0, 5).map((inq) => (
                          <tr key={inq.id} className="hover:bg-[#FAF9F6]/60">
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-[#1B4332]">{inq.customerName}</p>
                              <p className="text-xs text-[#1F2937]/65 tabular-nums">{inq.customerPhone}</p>
                            </td>
                            <td className="py-3.5 px-4 max-w-md">
                              <span className="inline-block text-[11px] font-semibold text-[#9C6B3B] mb-0.5">
                                {copy.inquiriesTab.types[inq.type] || inq.type}
                              </span>
                              <p className="font-medium text-[#1F2937] line-clamp-1">
                                {inq.subject?.[language] || inq.subject?.en}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                aria-label={`Status for ${inq.customerName}`}
                                value={inq.status}
                                onChange={(e) => updateInquiryStatus(inq.id, e.target.value)}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer focus:outline-none ${getStatusBadgeClasses(
                                  inq.status
                                )}`}
                              >
                                <option value="new">{copy.inquiriesTab.statuses.new}</option>
                                <option value="contacted">{copy.inquiriesTab.statuses.contacted}</option>
                                <option value="confirmed">{copy.inquiriesTab.statuses.confirmed}</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <a
                                href={buildReplyWhatsappHref(inq, siteConfig.whatsappNumber, language)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs font-semibold hover:bg-[#143326] transition-colors whitespace-nowrap"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
                                <span>{copy.inquiriesTab.replyWhatsappBtn}</span>
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* TAB 2: CATTLE MANAGEMENT */}
          {activeTab === 'cattle' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#1B4332]">{copy.cattleTab.title}</h2>
                  <p className="text-xs sm:text-sm text-[#1F2937]/70 mt-1">{copy.cattleTab.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={openAddCattleModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs sm:text-sm font-bold hover:bg-[#143326] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                  <span>{copy.cattleTab.addBtn}</span>
                </button>
              </div>

              {/* Search & Status Filter */}
              <div className="bg-white rounded-xl border border-[#1B4332]/12 p-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#1F2937]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor="admin-cattle-search" className="sr-only">
                    {copy.cattleTab.searchPlaceholder}
                  </label>
                  <input
                    id="admin-cattle-search"
                    type="text"
                    value={cattleSearch}
                    onChange={(e) => setCattleSearch(e.target.value)}
                    placeholder={copy.cattleTab.searchPlaceholder}
                    className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/15 text-sm focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
                <select
                  aria-label={copy.cattleTab.statusFilterAll}
                  value={cattleStatusFilter}
                  onChange={(e) => setCattleStatusFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/15 text-xs sm:text-sm font-medium text-[#1F2937] focus:outline-none focus:border-[#1B4332]"
                >
                  <option value="all">{copy.cattleTab.statusFilterAll}</option>
                  <option value="available">{copy.cattleTab.statuses.available}</option>
                  <option value="booked">{copy.cattleTab.statuses.booked}</option>
                  <option value="sold">{copy.cattleTab.statuses.sold}</option>
                </select>
              </div>

              {/* Cattle Table */}
              <div className="bg-white rounded-xl border border-[#1B4332]/12 overflow-hidden">
                {filteredCattle.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[#1F2937]/65">{copy.cattleTab.emptyTitle}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="bg-[#FAF9F6] text-[#1F2937]/70 border-b border-[#1B4332]/10">
                        <tr>
                          <th className="py-3 px-4 font-semibold">{copy.cattleTab.tableCols.cattle}</th>
                          <th className="py-3 px-4 font-semibold">{copy.cattleTab.tableCols.breed}</th>
                          <th className="py-3 px-4 font-semibold">{copy.cattleTab.tableCols.weight}</th>
                          <th className="py-3 px-4 font-semibold">{copy.cattleTab.tableCols.price}</th>
                          <th className="py-3 px-4 font-semibold">{copy.cattleTab.tableCols.status}</th>
                          <th className="py-3 px-4 font-semibold text-right">{copy.cattleTab.tableCols.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B4332]/10">
                        {filteredCattle.map((cattle) => {
                          const currentStatus =
                            cattle.status || (cattle.available ? 'available' : 'booked');
                          return (
                            <tr key={cattle.id} className="hover:bg-[#FAF9F6]/60">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#1B4332]/5 shrink-0 border border-[#1B4332]/10">
                                    <SafeImage
                                      src={cattle.image}
                                      alt={cattle.name[language]}
                                      fallbackTitle={cattle.tag}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <span className="text-xs font-bold text-[#9C6B3B] tabular-nums block">
                                      {cattle.tag}
                                    </span>
                                    <p className="font-bold text-[#1B4332] truncate max-w-[200px]">
                                      {cattle.name[language]}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#1F2937]">{cattle.breed[language]}</p>
                                <p className="text-xs text-[#1F2937]/60">{cattle.teeth[language]}</p>
                              </td>
                              <td className="py-3 px-4 font-bold text-[#1B4332] tabular-nums whitespace-nowrap">
                                {formatWeight(cattle.liveWeightKg, language)}
                              </td>
                              <td className="py-3 px-4 font-bold text-[#1B4332] tabular-nums whitespace-nowrap">
                                {formatPrice(cattle.priceBdt, language)}
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  aria-label={`${cattle.tag} status`}
                                  value={currentStatus}
                                  onChange={(e) => toggleCattleStatus(cattle.id, e.target.value)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer focus:outline-none ${getStatusBadgeClasses(
                                    currentStatus
                                  )}`}
                                >
                                  <option value="available">{copy.cattleTab.statuses.available}</option>
                                  <option value="booked">{copy.cattleTab.statuses.booked}</option>
                                  <option value="sold">{copy.cattleTab.statuses.sold}</option>
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setQrModalAnimal(cattle)}
                                    aria-label={`${copy.cattleTab.printQrBtn} ${cattle.tag}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D4A373]/20 border border-[#D4A373]/55 text-xs font-bold text-[#1B4332] hover:bg-[#D4A373]/35 cursor-pointer"
                                  >
                                    <QrCode className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                                    <span>{copy.cattleTab.printQrBtn}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openEditCattleModal(cattle)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs font-semibold text-[#1B4332] hover:bg-[#1B4332]/5 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{copy.cattleTab.editBtn}</span>
                                  </button>

                                  {confirmDeleteCattleId === cattle.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          deleteCattle(cattle.id);
                                          setConfirmDeleteCattleId(null);
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-[#991B1B] text-white text-xs font-bold cursor-pointer"
                                      >
                                        {copy.cattleTab.confirmDeleteBtn}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteCattleId(null)}
                                        className="px-2 py-1.5 rounded-lg border border-[#1F2937]/20 text-xs cursor-pointer"
                                      >
                                        {copy.cattleTab.cancelDeleteBtn}
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteCattleId(cattle.id)}
                                      aria-label={`${copy.cattleTab.deleteBtn} ${cattle.tag}`}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#991B1B]/25 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* TAB 3: OTHER LIVESTOCK MANAGEMENT */}
          {activeTab === 'livestock' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#1B4332]">{copy.livestockTab.title}</h2>
                  <p className="text-xs sm:text-sm text-[#1F2937]/70 mt-1">{copy.livestockTab.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={openAddLivestockModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs sm:text-sm font-bold hover:bg-[#143326] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                  <span>{copy.livestockTab.addBtn}</span>
                </button>
              </div>

              {/* Search, Category & Status Filter */}
              <div className="bg-white rounded-xl border border-[#1B4332]/12 p-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#1F2937]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor="admin-livestock-search" className="sr-only">
                    {copy.livestockTab.searchPlaceholder}
                  </label>
                  <input
                    id="admin-livestock-search"
                    type="text"
                    value={livestockSearch}
                    onChange={(e) => setLivestockSearch(e.target.value)}
                    placeholder={copy.livestockTab.searchPlaceholder}
                    className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/15 text-sm focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
                <select
                  id="admin-livestock-category-filter"
                  aria-label={copy.livestockTab.categoryFilterAll}
                  value={livestockCategoryFilter}
                  onChange={(e) => setLivestockCategoryFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/15 text-xs sm:text-sm font-medium text-[#1F2937] focus:outline-none focus:border-[#1B4332]"
                >
                  <option value="all">{copy.livestockTab.categoryFilterAll}</option>
                  {Object.entries(LIVESTOCK_CATEGORY_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta[language]}
                    </option>
                  ))}
                </select>
                <select
                  id="admin-livestock-status-filter"
                  aria-label={copy.livestockTab.statusFilterAll}
                  value={livestockStatusFilter}
                  onChange={(e) => setLivestockStatusFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/15 text-xs sm:text-sm font-medium text-[#1F2937] focus:outline-none focus:border-[#1B4332]"
                >
                  <option value="all">{copy.livestockTab.statusFilterAll}</option>
                  <option value="Available">{copy.livestockTab.statuses.Available}</option>
                  <option value="Booked">{copy.livestockTab.statuses.Booked}</option>
                  <option value="Sold">{copy.livestockTab.statuses.Sold}</option>
                </select>
              </div>

              <div className="bg-white rounded-xl border border-[#1B4332]/12 overflow-hidden">
                {filteredLivestock.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[#1F2937]/65">{copy.livestockTab.emptyTitle}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="bg-[#FAF9F6] text-[#1F2937]/70 border-b border-[#1B4332]/10">
                        <tr>
                          <th className="py-3 px-4 font-semibold">{copy.livestockTab.tableCols.animal}</th>
                          <th className="py-3 px-4 font-semibold">{copy.livestockTab.tableCols.categoryBreed}</th>
                          <th className="py-3 px-4 font-semibold">{copy.livestockTab.tableCols.weight}</th>
                          <th className="py-3 px-4 font-semibold">{copy.livestockTab.tableCols.price}</th>
                          <th className="py-3 px-4 font-semibold">{copy.livestockTab.tableCols.status}</th>
                          <th className="py-3 px-4 font-semibold text-right">{copy.livestockTab.tableCols.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B4332]/10">
                        {filteredLivestock.map((item) => {
                          const currentStatus = item.status || 'Available';
                          const statusKey = currentStatus.toLowerCase();
                          return (
                            <tr key={item.id} className="hover:bg-[#FAF9F6]/60">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#1B4332]/5 shrink-0 border border-[#1B4332]/10">
                                    <SafeImage
                                      src={item.image}
                                      alt={item.name[language]}
                                      fallbackTitle={item.tagId}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <span className="text-xs font-bold text-[#9C6B3B] tabular-nums block">
                                      {item.tagId}
                                    </span>
                                    <p className="font-bold text-[#1B4332] truncate max-w-[210px]">
                                      {item.name[language]}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <p className="font-semibold text-[#1B4332]">
                                  {LIVESTOCK_CATEGORY_META[item.category]?.[language] || item.categoryLabel?.[language]}
                                </p>
                                <p className="text-xs text-[#1F2937]/65">
                                  {item.breed[language]} · {item.teeth[language]}
                                </p>
                              </td>
                              <td className="py-3 px-4 font-bold text-[#1B4332] tabular-nums whitespace-nowrap">
                                {formatWeight(item.liveWeightKg, language)}
                              </td>
                              <td className="py-3 px-4 font-bold text-[#1B4332] tabular-nums whitespace-nowrap">
                                {formatPrice(item.priceBDT, language)}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <select
                                  aria-label={`${item.tagId} status`}
                                  value={currentStatus}
                                  onChange={(e) => toggleLivestockStatus(item.id, e.target.value)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer focus:outline-none ${getStatusBadgeClasses(
                                    statusKey
                                  )}`}
                                >
                                  <option value="Available">{copy.livestockTab.statuses.Available}</option>
                                  <option value="Booked">{copy.livestockTab.statuses.Booked}</option>
                                  <option value="Sold">{copy.livestockTab.statuses.Sold}</option>
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setQrModalAnimal(item)}
                                    aria-label={`${copy.livestockTab.printQrBtn} ${item.tagId}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D4A373]/20 border border-[#D4A373]/55 text-xs font-bold text-[#1B4332] hover:bg-[#D4A373]/35 cursor-pointer"
                                  >
                                    <QrCode className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                                    <span>{copy.livestockTab.printQrBtn}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openEditLivestockModal(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#1B4332]/20 text-xs font-semibold text-[#1B4332] hover:bg-[#1B4332]/5 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{copy.livestockTab.editBtn}</span>
                                  </button>

                                  {confirmDeleteLivestockId === item.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          deleteLivestock(item.id);
                                          setConfirmDeleteLivestockId(null);
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-[#991B1B] text-white text-xs font-bold cursor-pointer"
                                      >
                                        {copy.livestockTab.confirmDeleteBtn}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteLivestockId(null)}
                                        className="px-2 py-1.5 rounded-lg border border-[#1F2937]/20 text-xs cursor-pointer"
                                      >
                                        {copy.livestockTab.cancelDeleteBtn}
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteLivestockId(item.id)}
                                      aria-label={`${copy.livestockTab.deleteBtn} ${item.tagId}`}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#991B1B]/25 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* TAB 4: CUSTOMER INQUIRIES & VISITS */}
          {activeTab === 'inquiries' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#1B4332]">{copy.inquiriesTab.title}</h2>
                  <p className="text-xs sm:text-sm text-[#1F2937]/70 mt-1">{copy.inquiriesTab.subtitle}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'all', label: copy.inquiriesTab.filterAll },
                    { key: 'new', label: copy.inquiriesTab.statuses.new },
                    { key: 'contacted', label: copy.inquiriesTab.statuses.contacted },
                    { key: 'confirmed', label: copy.inquiriesTab.statuses.confirmed },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setInquiryFilter(f.key)}
                      aria-pressed={inquiryFilter === f.key}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        inquiryFilter === f.key
                          ? 'bg-[#1B4332] text-[#FAF9F6]'
                          : 'bg-white text-[#1F2937]/80 border border-[#1B4332]/15 hover:border-[#1B4332]/35'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredInquiries.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#1B4332]/12 p-8 text-center text-sm text-[#1F2937]/65">
                  {copy.inquiriesTab.emptyTitle}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredInquiries.map((inq) => (
                    <article
                      key={inq.id}
                      className="bg-white rounded-xl border border-[#1B4332]/12 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2.5 py-0.5 rounded-md bg-[#D4A373]/25 text-[#6B4A1E] font-bold">
                            {copy.inquiriesTab.types[inq.type] || inq.type}
                          </span>
                          <span className="font-bold text-[#1B4332]">{inq.customerName}</span>
                          <span className="text-[#1F2937]/65 tabular-nums">{inq.customerPhone}</span>
                          <span className="text-[#1F2937]/45 uppercase font-display-en text-[11px]">
                            · {inq.channel}
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-bold text-[#1B4332]">
                          {inq.subject?.[language] || inq.subject?.en}
                        </h3>

                        {inq.message && (
                          <p className="text-xs sm:text-sm text-[#1F2937]/75 whitespace-pre-line leading-relaxed bg-[#FAF9F6] rounded-lg px-3.5 py-2.5 border border-[#1B4332]/8">
                            {inq.message}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2.5 shrink-0">
                        <select
                          aria-label={`Status for ${inq.customerName}`}
                          value={inq.status}
                          onChange={(e) => updateInquiryStatus(inq.id, e.target.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer focus:outline-none ${getStatusBadgeClasses(
                            inq.status
                          )}`}
                        >
                          <option value="new">{copy.inquiriesTab.statuses.new}</option>
                          <option value="contacted">{copy.inquiriesTab.statuses.contacted}</option>
                          <option value="confirmed">{copy.inquiriesTab.statuses.confirmed}</option>
                        </select>

                        <div className="flex items-center gap-2">
                          <a
                            href={buildReplyWhatsappHref(inq, siteConfig.whatsappNumber, language)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs font-semibold hover:bg-[#143326] transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
                            <span>{copy.inquiriesTab.replyWhatsappBtn}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => deleteInquiry(inq.id)}
                            aria-label={`${copy.inquiriesTab.deleteBtn} ${inq.customerName}`}
                            className="p-2 rounded-lg border border-[#991B1B]/25 text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 5: VIRAL GUESS THE WEIGHT CONTEST */}
          {activeTab === 'contest' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1B4332]">
                  {copy.contestTab.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#1F2937]/70 mt-1">
                  {copy.contestTab.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Contest Configuration Form */}
                <form
                  onSubmit={handleSaveContest}
                  className="xl:col-span-5 bg-white rounded-2xl border border-[#1B4332]/12 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1B4332]/10">
                    <h3 className="text-base font-bold text-[#1B4332] flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-[#9C6B3B]" aria-hidden="true" />
                      <span>{copy.contestTab.configTitle}</span>
                    </h3>
                    {featuredActualWeightKg > 0 && (
                      <span className="px-2.5 py-1 rounded-md bg-[#1B4332] text-[#D4A373] text-xs font-bold tabular-nums">
                        {copy.contestTab.actualWeightBadge}:{' '}
                        {formatWeight(featuredActualWeightKg, language)}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1B4332] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contestForm.isActive}
                        onChange={(e) =>
                          setContestForm({ ...contestForm, isActive: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#1B4332] rounded"
                      />
                      <span>{copy.contestTab.activeToggleLabel}</span>
                    </label>

                    <label className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1B4332] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contestForm.hideExactWeight}
                        onChange={(e) =>
                          setContestForm({ ...contestForm, hideExactWeight: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#1B4332] rounded"
                      />
                      <span>{copy.contestTab.hideWeightToggleLabel}</span>
                    </label>
                  </div>

                  <div>
                    <label
                      htmlFor="contest-animal-select"
                      className="block text-xs font-semibold text-[#1B4332] mb-1.5"
                    >
                      {copy.contestTab.featuredAnimalLabel}
                    </label>
                    <select
                      id="contest-animal-select"
                      value={contestForm.featuredAnimalTag}
                      onChange={(e) =>
                        setContestForm({ ...contestForm, featuredAnimalTag: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-xs sm:text-sm font-semibold text-[#1B4332] focus:outline-none focus:border-[#1B4332]"
                    >
                      {allContestAnimalOptions.map((opt) => (
                        <option key={opt.tag} value={opt.tag}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="contest-prize-bn"
                        className="block text-xs font-semibold text-[#1B4332] mb-1.5"
                      >
                        {copy.contestTab.prizeBnLabel}
                      </label>
                      <input
                        id="contest-prize-bn"
                        type="text"
                        value={contestForm.prizeTitle_bn}
                        onChange={(e) =>
                          setContestForm({ ...contestForm, prizeTitle_bn: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contest-prize-en"
                        className="block text-xs font-semibold text-[#1B4332] mb-1.5"
                      >
                        {copy.contestTab.prizeEnLabel}
                      </label>
                      <input
                        id="contest-prize-en"
                        type="text"
                        value={contestForm.prizeTitle_en}
                        onChange={(e) =>
                          setContestForm({ ...contestForm, prizeTitle_en: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contest-deadline"
                      className="block text-xs font-semibold text-[#1B4332] mb-1.5"
                    >
                      {copy.contestTab.deadlineLabel}
                    </label>
                    <input
                      id="contest-deadline"
                      type="datetime-local"
                      value={contestForm.deadline}
                      onChange={(e) =>
                        setContestForm({ ...contestForm, deadline: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm font-display-en tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contest-fb-post"
                      className="block text-xs font-semibold text-[#1B4332] mb-1.5"
                    >
                      {copy.contestTab.facebookPostLabel}
                    </label>
                    <input
                      id="contest-fb-post"
                      type="url"
                      value={contestForm.facebookPostUrl}
                      onChange={(e) =>
                        setContestForm({ ...contestForm, facebookPostUrl: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm font-display-en"
                    />
                  </div>

                  {contestSaved && (
                    <div className="flex items-center gap-2 rounded-lg bg-[#1B4332]/10 border border-[#1B4332]/20 px-3.5 py-2.5 text-xs font-semibold text-[#1B4332]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{copy.contestTab.savedNotice}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs sm:text-sm font-bold hover:bg-[#143326] transition-colors cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                    <span>{copy.contestTab.saveBtn}</span>
                  </button>
                </form>

                {/* Admin Leaderboard Table Sorted by Closest Guess */}
                <div className="xl:col-span-7 bg-white rounded-2xl border border-[#1B4332]/12 overflow-hidden">
                  <div className="p-5 border-b border-[#1B4332]/10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#1B4332]">
                        {copy.contestTab.leaderboardTitle}
                      </h3>
                      <p className="text-xs text-[#1F2937]/70 mt-0.5">
                        {copy.contestTab.leaderboardSubtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <span className="px-2.5 py-1 rounded-md bg-[#FAF9F6] border border-[#1B4332]/12 font-semibold text-[#1B4332]">
                        {copy.contestTab.totalEntriesLabel}:{' '}
                        {formatLocalizedNumber(sortedContestLeaderboard.length, language)}
                      </span>
                      {sortedContestLeaderboard.length > 0 && (
                        <span className="px-2.5 py-1 rounded-md bg-[#D4A373]/25 font-bold text-[#1B4332]">
                          {copy.contestTab.closestDiffLabel}:{' '}
                          {formatLocalizedNumber(sortedContestLeaderboard[0].diffKg, language)}{' '}
                          {t.meta.kg}
                        </span>
                      )}
                    </div>
                  </div>

                  {sortedContestLeaderboard.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#1F2937]/65">
                      {copy.contestTab.emptyLeaderboard}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead className="bg-[#FAF9F6] text-[#1F2937]/70 border-b border-[#1B4332]/10">
                          <tr>
                            <th className="py-3 px-4 font-semibold">
                              {copy.contestTab.tableCols.rank}
                            </th>
                            <th className="py-3 px-4 font-semibold">
                              {copy.contestTab.tableCols.participant}
                            </th>
                            <th className="py-3 px-4 font-semibold">
                              {copy.contestTab.tableCols.animal}
                            </th>
                            <th className="py-3 px-4 font-semibold">
                              {copy.contestTab.tableCols.guess}
                            </th>
                            <th className="py-3 px-4 font-semibold">
                              {copy.contestTab.tableCols.diff}
                            </th>
                            <th className="py-3 px-4 font-semibold text-right">
                              {copy.contestTab.tableCols.action}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1B4332]/10">
                          {sortedContestLeaderboard.map((entry) => {
                            const isLeader = entry.rank === 1;
                            return (
                              <tr
                                key={entry.id}
                                className={
                                  isLeader ? 'bg-[#D4A373]/16' : 'hover:bg-[#FAF9F6]/60'
                                }
                              >
                                <td className="py-3 px-4 font-bold tabular-nums">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs ${
                                      isLeader
                                        ? 'bg-[#1B4332] text-[#D4A373]'
                                        : 'bg-[#FAF9F6] text-[#1F2937]/75 border border-[#1B4332]/10'
                                    }`}
                                  >
                                    #{formatLocalizedNumber(entry.rank, language)}
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-[#1B4332]">
                                      {entry.customerName}
                                    </span>
                                    {isLeader && (
                                      <span className="px-1.5 py-0.5 rounded bg-[#D4A373] text-[#1B4332] text-[10px] font-extrabold">
                                        {entry.isExactMatch
                                          ? copy.contestTab.exactBadge
                                          : copy.contestTab.winnerBadge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-[#1F2937]/65 tabular-nums">
                                    {entry.customerPhone}
                                  </p>
                                </td>
                                <td className="py-3 px-4 font-display-en font-bold text-[#9C6B3B] tabular-nums whitespace-nowrap">
                                  {entry.animalTag}
                                </td>
                                <td className="py-3 px-4 font-bold text-[#1B4332] tabular-nums whitespace-nowrap">
                                  {formatWeight(entry.guessedWeightKg, language)}
                                </td>
                                <td className="py-3 px-4 font-bold tabular-nums whitespace-nowrap">
                                  <span
                                    className={
                                      entry.diffKg === 0 ? 'text-[#1B4332]' : 'text-[#9C6B3B]'
                                    }
                                  >
                                    ± {formatLocalizedNumber(entry.diffKg, language)} {t.meta.kg}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => deleteContestEntry(entry.id)}
                                    aria-label={`${copy.contestTab.deleteBtn} ${entry.customerName}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#991B1B]/25 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* TAB 6: FARM & SOCIAL SETTINGS */}
          {activeTab === 'settings' && (
            <section className="space-y-5 max-w-4xl">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1B4332]">{copy.settingsTab.title}</h2>
                <p className="text-xs sm:text-sm text-[#1F2937]/70 mt-1">{copy.settingsTab.subtitle}</p>
              </div>

              <form
                onSubmit={handleSaveSettings}
                className="bg-white rounded-2xl border border-[#1B4332]/12 p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="set-fb" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                      {copy.settingsTab.facebookLabel}
                    </label>
                    <input
                      id="set-fb"
                      type="url"
                      value={settingsForm.facebookUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm font-display-en focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-wa" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                      {copy.settingsTab.whatsappLabel}
                    </label>
                    <input
                      id="set-wa"
                      type="text"
                      value={settingsForm.whatsappNumber}
                      onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm font-display-en tabular-nums focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="set-phone-bn" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                      {copy.settingsTab.hotlineBnLabel}
                    </label>
                    <input
                      id="set-phone-bn"
                      type="text"
                      value={settingsForm.phoneBn}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phoneBn: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-phone-en" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                      {copy.settingsTab.hotlineEnLabel}
                    </label>
                    <input
                      id="set-phone-en"
                      type="text"
                      value={settingsForm.phone}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm font-display-en focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="set-addr-bn" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                      {copy.settingsTab.addressBnLabel}
                    </label>
                    <input
                      id="set-addr-bn"
                      type="text"
                      value={settingsForm.farmAddress_bn}
                      onChange={(e) => setSettingsForm({ ...settingsForm, farmAddress_bn: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-addr-en" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                      {copy.settingsTab.addressEnLabel}
                    </label>
                    <input
                      id="set-addr-en"
                      type="text"
                      value={settingsForm.farmAddress_en}
                      onChange={(e) => setSettingsForm({ ...settingsForm, farmAddress_en: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                </div>

                {/* Announcement Bar Section */}
                <div className="pt-4 border-t border-[#1B4332]/10 space-y-4">
                  <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1B4332] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsForm.announcementEnabled}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, announcementEnabled: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#1B4332] rounded"
                    />
                    <span>{copy.settingsTab.announcementToggleLabel}</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="set-ann-bn" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                        {copy.settingsTab.announcementBnLabel}
                      </label>
                      <input
                        id="set-ann-bn"
                        type="text"
                        value={settingsForm.announcementText_bn}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, announcementText_bn: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>
                    <div>
                      <label htmlFor="set-ann-en" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                        {copy.settingsTab.announcementEnLabel}
                      </label>
                      <input
                        id="set-ann-en"
                        type="text"
                        value={settingsForm.announcementText_en}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, announcementText_en: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>
                  </div>
                </div>

                {/* Hero Titles */}
                <div className="pt-4 border-t border-[#1B4332]/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="set-hero-bn" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                      {copy.settingsTab.heroTitleBnLabel}
                    </label>
                    <input
                      id="set-hero-bn"
                      type="text"
                      value={settingsForm.heroTitle_bn}
                      onChange={(e) => setSettingsForm({ ...settingsForm, heroTitle_bn: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-hero-en" className="block text-xs font-semibold text-[#1B4332] mb-1.5">
                      {copy.settingsTab.heroTitleEnLabel}
                    </label>
                    <input
                      id="set-hero-en"
                      type="text"
                      value={settingsForm.heroTitle_en}
                      onChange={(e) => setSettingsForm({ ...settingsForm, heroTitle_en: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>
                </div>

                {settingsSaved && (
                  <div className="flex items-center gap-2 rounded-lg bg-[#1B4332]/10 border border-[#1B4332]/20 px-4 py-3 text-xs sm:text-sm font-semibold text-[#1B4332]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{copy.settingsTab.savedNotice}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-sm font-bold hover:bg-[#143326] transition-colors cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                  <span>{copy.settingsTab.saveBtn}</span>
                </button>
              </form>
            </section>
          )}
        </main>
      </div>

      {/* ADD / EDIT CATTLE MODAL */}
      {cattleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F271D]/65 backdrop-blur-xs"
          onClick={() => setCattleModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cattle-form-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF9F6] rounded-2xl border border-[#1B4332]/15 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="sticky top-0 z-10 bg-white border-b border-[#1B4332]/12 px-6 py-4 flex items-center justify-between">
              <h2 id="cattle-form-title" className="text-lg font-bold text-[#1B4332]">
                {editingCattleId ? copy.cattleTab.modal.editTitle : copy.cattleTab.modal.addTitle}
              </h2>
              <button
                type="button"
                onClick={() => setCattleModalOpen(false)}
                aria-label={copy.cattleTab.modal.cancelBtn}
                className="w-8 h-8 rounded-lg border border-[#1B4332]/15 flex items-center justify-center text-[#1F2937] hover:bg-[#1B4332]/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCattle} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="cf-tag" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.tagLabel}
                  </label>
                  <input
                    id="cf-tag"
                    type="text"
                    value={cattleForm.tag}
                    onChange={(e) => setCattleForm({ ...cattleForm, tag: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm font-display-en"
                  />
                </div>
                <div>
                  <label htmlFor="cf-breedkey" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.breedKeyLabel}
                  </label>
                  <select
                    id="cf-breedkey"
                    value={cattleForm.breedKey}
                    onChange={(e) => {
                      const nextKey = e.target.value;
                      setCattleForm({
                        ...cattleForm,
                        breedKey: nextKey,
                        breed_bn: BREED_LABEL_MAP[nextKey]?.bn || cattleForm.breed_bn,
                        breed_en: BREED_LABEL_MAP[nextKey]?.en || cattleForm.breed_en,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  >
                    <option value="deshi">Deshi</option>
                    <option value="sahiwal">Sahiwal</option>
                    <option value="friesian">Holstein Friesian</option>
                    <option value="cross">Cross</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cf-status" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.statusLabel}
                  </label>
                  <select
                    id="cf-status"
                    value={cattleForm.status}
                    onChange={(e) => setCattleForm({ ...cattleForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  >
                    <option value="available">{copy.cattleTab.statuses.available}</option>
                    <option value="booked">{copy.cattleTab.statuses.booked}</option>
                    <option value="sold">{copy.cattleTab.statuses.sold}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cf-name-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.nameBnLabel}
                  </label>
                  <input
                    id="cf-name-bn"
                    type="text"
                    value={cattleForm.name_bn}
                    onChange={(e) => setCattleForm({ ...cattleForm, name_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cf-name-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.nameEnLabel}
                  </label>
                  <input
                    id="cf-name-en"
                    type="text"
                    value={cattleForm.name_en}
                    onChange={(e) => setCattleForm({ ...cattleForm, name_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cf-breed-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.breedBnLabel}
                  </label>
                  <input
                    id="cf-breed-bn"
                    type="text"
                    value={cattleForm.breed_bn}
                    onChange={(e) => setCattleForm({ ...cattleForm, breed_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cf-breed-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.breedEnLabel}
                  </label>
                  <input
                    id="cf-breed-en"
                    type="text"
                    value={cattleForm.breed_en}
                    onChange={(e) => setCattleForm({ ...cattleForm, breed_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cf-weight" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.weightLabel}
                  </label>
                  <input
                    id="cf-weight"
                    type="number"
                    value={cattleForm.liveWeightKg}
                    onChange={(e) => setCattleForm({ ...cattleForm, liveWeightKg: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="cf-price" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.priceLabel}
                  </label>
                  <input
                    id="cf-price"
                    type="number"
                    value={cattleForm.priceBdt}
                    onChange={(e) => setCattleForm({ ...cattleForm, priceBdt: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cf-teeth-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.teethBnLabel}
                  </label>
                  <input
                    id="cf-teeth-bn"
                    type="text"
                    value={cattleForm.teeth_bn}
                    onChange={(e) => setCattleForm({ ...cattleForm, teeth_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cf-teeth-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.teethEnLabel}
                  </label>
                  <input
                    id="cf-teeth-en"
                    type="text"
                    value={cattleForm.teeth_en}
                    onChange={(e) => setCattleForm({ ...cattleForm, teeth_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cf-color-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.colorBnLabel}
                  </label>
                  <input
                    id="cf-color-bn"
                    type="text"
                    value={cattleForm.color_bn}
                    onChange={(e) => setCattleForm({ ...cattleForm, color_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cf-color-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.colorEnLabel}
                  </label>
                  <input
                    id="cf-color-en"
                    type="text"
                    value={cattleForm.color_en}
                    onChange={(e) => setCattleForm({ ...cattleForm, color_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
              </div>

              {/* Image URL + Live Preview */}
              <div className="bg-white rounded-xl border border-[#1B4332]/12 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-8 space-y-2">
                  <label htmlFor="cf-img" className="block text-xs font-semibold text-[#1B4332]">
                    {copy.cattleTab.modal.imageUrlLabel}
                  </label>
                  <input
                    id="cf-img"
                    type="text"
                    value={cattleForm.image}
                    onChange={(e) => setCattleForm({ ...cattleForm, image: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-xs font-display-en"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {CATTLE_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setCattleForm({ ...cattleForm, image: preset.url })}
                        className="px-2 py-1 rounded bg-[#FAF9F6] border border-[#1B4332]/15 text-[11px] font-semibold text-[#1B4332] hover:bg-[#1B4332]/5 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-4">
                  <span className="block text-[11px] font-semibold text-[#1F2937]/60 mb-1">
                    {copy.cattleTab.modal.imagePreviewLabel}
                  </span>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#FAF9F6] border border-[#1B4332]/12">
                    <SafeImage
                      src={cattleForm.image}
                      alt={cattleForm.name_en || cattleForm.tag}
                      fallbackTitle={cattleForm.tag || 'Preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="cf-feed-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.feedingBnLabel}
                  </label>
                  <textarea
                    id="cf-feed-bn"
                    rows={2}
                    value={cattleForm.feedingHistory_bn}
                    onChange={(e) => setCattleForm({ ...cattleForm, feedingHistory_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="cf-feed-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.cattleTab.modal.feedingEnLabel}
                  </label>
                  <textarea
                    id="cf-feed-en"
                    rows={2}
                    value={cattleForm.feedingHistory_en}
                    onChange={(e) => setCattleForm({ ...cattleForm, feedingHistory_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-xs"
                  />
                </div>
              </div>

              {cattleFormError && (
                <p role="alert" className="text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5">
                  {copy.cattleTab.modal.validationError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#1B4332]/10">
                <button
                  type="button"
                  onClick={() => setCattleModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#1B4332]/20 text-xs sm:text-sm font-semibold text-[#1F2937] cursor-pointer"
                >
                  {copy.cattleTab.modal.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs sm:text-sm font-bold hover:bg-[#143326] cursor-pointer"
                >
                  {copy.cattleTab.modal.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT OTHER LIVESTOCK MODAL */}
      {livestockModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F271D]/65 backdrop-blur-xs"
          onClick={() => setLivestockModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="livestock-form-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF9F6] rounded-2xl border border-[#1B4332]/15 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="sticky top-0 z-10 bg-white border-b border-[#1B4332]/12 px-6 py-4 flex items-center justify-between">
              <h2 id="livestock-form-title" className="text-lg font-bold text-[#1B4332]">
                {editingLivestockId ? copy.livestockTab.modal.editTitle : copy.livestockTab.modal.addTitle}
              </h2>
              <button
                type="button"
                onClick={() => setLivestockModalOpen(false)}
                aria-label={copy.livestockTab.modal.cancelBtn}
                className="w-8 h-8 rounded-lg border border-[#1B4332]/15 flex items-center justify-center text-[#1F2937] hover:bg-[#1B4332]/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLivestock} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="lf-tag" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.tagLabel}
                  </label>
                  <input
                    id="lf-tag"
                    type="text"
                    value={livestockForm.tagId}
                    onChange={(e) => setLivestockForm({ ...livestockForm, tagId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm font-display-en"
                  />
                </div>
                <div>
                  <label htmlFor="lf-category" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.categoryLabel}
                  </label>
                  <select
                    id="lf-category"
                    value={livestockForm.category}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      const catDefaults = LIVESTOCK_BREED_DEFAULTS[nextCat];
                      const shouldSwapImg =
                        !editingLivestockId || LIVESTOCK_DEFAULT_IMAGE_URLS.has(livestockForm.image);
                      setLivestockForm({
                        ...livestockForm,
                        category: nextCat,
                        breed_bn: editingLivestockId
                          ? livestockForm.breed_bn
                          : catDefaults?.bn || livestockForm.breed_bn,
                        breed_en: editingLivestockId
                          ? livestockForm.breed_en
                          : catDefaults?.en || livestockForm.breed_en,
                        image: shouldSwapImg
                          ? LIVESTOCK_CATEGORY_META[nextCat]?.image || livestockForm.image
                          : livestockForm.image,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  >
                    {Object.entries(LIVESTOCK_CATEGORY_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.bn} ({meta.en})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="lf-status" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.statusLabel}
                  </label>
                  <select
                    id="lf-status"
                    value={livestockForm.status}
                    onChange={(e) => setLivestockForm({ ...livestockForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  >
                    <option value="Available">{copy.livestockTab.statuses.Available}</option>
                    <option value="Booked">{copy.livestockTab.statuses.Booked}</option>
                    <option value="Sold">{copy.livestockTab.statuses.Sold}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="lf-name-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.nameBnLabel}
                  </label>
                  <input
                    id="lf-name-bn"
                    type="text"
                    value={livestockForm.name_bn}
                    onChange={(e) => setLivestockForm({ ...livestockForm, name_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="lf-name-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.nameEnLabel}
                  </label>
                  <input
                    id="lf-name-en"
                    type="text"
                    value={livestockForm.name_en}
                    onChange={(e) => setLivestockForm({ ...livestockForm, name_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="lf-breed-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.breedBnLabel}
                  </label>
                  <input
                    id="lf-breed-bn"
                    type="text"
                    value={livestockForm.breed_bn}
                    onChange={(e) => setLivestockForm({ ...livestockForm, breed_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="lf-breed-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.breedEnLabel}
                  </label>
                  <input
                    id="lf-breed-en"
                    type="text"
                    value={livestockForm.breed_en}
                    onChange={(e) => setLivestockForm({ ...livestockForm, breed_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="lf-weight" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.weightLabel}
                  </label>
                  <input
                    id="lf-weight"
                    type="number"
                    value={livestockForm.liveWeightKg}
                    onChange={(e) => setLivestockForm({ ...livestockForm, liveWeightKg: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="lf-price" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.priceLabel}
                  </label>
                  <input
                    id="lf-price"
                    type="number"
                    value={livestockForm.priceBDT}
                    onChange={(e) => setLivestockForm({ ...livestockForm, priceBDT: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="lf-teeth-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.teethBnLabel}
                  </label>
                  <input
                    id="lf-teeth-bn"
                    type="text"
                    value={livestockForm.teeth_bn}
                    onChange={(e) => setLivestockForm({ ...livestockForm, teeth_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="lf-teeth-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.teethEnLabel}
                  </label>
                  <input
                    id="lf-teeth-en"
                    type="text"
                    value={livestockForm.teeth_en}
                    onChange={(e) => setLivestockForm({ ...livestockForm, teeth_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="lf-color-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.colorBnLabel}
                  </label>
                  <input
                    id="lf-color-bn"
                    type="text"
                    value={livestockForm.color_bn}
                    onChange={(e) => setLivestockForm({ ...livestockForm, color_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="lf-color-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.colorEnLabel}
                  </label>
                  <input
                    id="lf-color-en"
                    type="text"
                    value={livestockForm.color_en}
                    onChange={(e) => setLivestockForm({ ...livestockForm, color_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-sm"
                  />
                </div>
              </div>

              {/* Image URL + Live Preview */}
              <div className="bg-white rounded-xl border border-[#1B4332]/12 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-8 space-y-2">
                  <label htmlFor="lf-img" className="block text-xs font-semibold text-[#1B4332]">
                    {copy.livestockTab.modal.imageUrlLabel}
                  </label>
                  <input
                    id="lf-img"
                    type="text"
                    value={livestockForm.image}
                    onChange={(e) => setLivestockForm({ ...livestockForm, image: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-xs font-display-en"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {LIVESTOCK_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setLivestockForm({ ...livestockForm, image: preset.url })}
                        className="px-2 py-1 rounded bg-[#FAF9F6] border border-[#1B4332]/15 text-[11px] font-semibold text-[#1B4332] hover:bg-[#1B4332]/5 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-4">
                  <span className="block text-[11px] font-semibold text-[#1F2937]/60 mb-1">
                    {copy.livestockTab.modal.imagePreviewLabel}
                  </span>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#FAF9F6] border border-[#1B4332]/12">
                    <SafeImage
                      src={livestockForm.image}
                      alt={livestockForm.name_en || livestockForm.tagId}
                      fallbackTitle={livestockForm.tagId || 'Preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="lf-health-bn" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.healthBnLabel}
                  </label>
                  <textarea
                    id="lf-health-bn"
                    rows={2}
                    value={livestockForm.healthNote_bn}
                    onChange={(e) => setLivestockForm({ ...livestockForm, healthNote_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="lf-health-en" className="block text-xs font-semibold text-[#1B4332] mb-1">
                    {copy.livestockTab.modal.healthEnLabel}
                  </label>
                  <textarea
                    id="lf-health-en"
                    rows={2}
                    value={livestockForm.healthNote_en}
                    onChange={(e) => setLivestockForm({ ...livestockForm, healthNote_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#1B4332]/18 text-xs"
                  />
                </div>
              </div>

              {livestockFormError && (
                <p role="alert" className="text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5">
                  {copy.livestockTab.modal.validationError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#1B4332]/10">
                <button
                  type="button"
                  onClick={() => setLivestockModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#1B4332]/20 text-xs sm:text-sm font-semibold text-[#1F2937] cursor-pointer"
                >
                  {copy.livestockTab.modal.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs sm:text-sm font-bold hover:bg-[#143326] cursor-pointer"
                >
                  {copy.livestockTab.modal.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {qrModalAnimal && (
        <QrTagModal animal={qrModalAnimal} onClose={() => setQrModalAnimal(null)} />
      )}
    </div>
  );
}
