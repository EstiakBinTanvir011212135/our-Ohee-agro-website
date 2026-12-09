import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useStore } from '../../context/StoreContext';
import { ADMIN_CREDENTIALS } from '../../context/storeHelpers';
import { formatLocalizedNumber } from '../../utils/formatters';

export default function AdminLogin({ onBackToSite }) {
  const { language, setLanguage, t } = useLanguage();
  const {
    cattleList,
    otherLivestock,
    inquiries,
    isAdminAuthenticated,
    adminEmail,
    loginAdmin,
    logoutAdmin,
    resetStoreData,
  } = useStore();

  const copy = t.adminLogin;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const [resetNotice, setResetNotice] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorKey('empty');
      return;
    }
    const result = loginAdmin(email, password);
    if (!result.ok) {
      setErrorKey('invalid');
      return;
    }
    setErrorKey(null);
  };

  const handleFillDemo = () => {
    setEmail(ADMIN_CREDENTIALS.email);
    setPassword(ADMIN_CREDENTIALS.password);
    setErrorKey(null);
  };

  const handleResetDemo = () => {
    resetStoreData();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 4000);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F2937] flex flex-col">
      {/* Minimal Top Utility Bar */}
      <header className="border-b border-[#1B4332]/12 bg-white/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#1B4332] hover:text-[#143326] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{copy.backToSite}</span>
          </button>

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
        </div>
      </header>

      {/* Main Auth Container */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        {isAdminAuthenticated ? (
          <section className="w-full max-w-xl bg-white rounded-2xl border border-[#1B4332]/15 shadow-lg overflow-hidden">
            <div className="bg-[#1B4332] text-[#FAF9F6] px-6 sm:px-8 py-6">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4A373] mb-2">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{copy.sessionReadyBadge}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                {copy.sessionReadyTitle}
              </h1>
              <p className="text-xs sm:text-sm text-[#FAF9F6]/80 mt-1 font-display-en">
                {adminEmail}
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <p className="text-sm text-[#1F2937]/80 leading-relaxed">
                {copy.sessionReadyDesc}
              </p>

              {/* Live Store State Overview */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#FAF9F6] border border-[#1B4332]/12 p-4 text-center">
                  <span className="block text-xl sm:text-2xl font-bold text-[#1B4332] tabular-nums">
                    {formatLocalizedNumber(cattleList.length, language)}
                  </span>
                  <span className="text-xs text-[#1F2937]/70 mt-1 block">
                    {copy.statsLabels.cattle}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAF9F6] border border-[#1B4332]/12 p-4 text-center">
                  <span className="block text-xl sm:text-2xl font-bold text-[#1B4332] tabular-nums">
                    {formatLocalizedNumber(otherLivestock.length, language)}
                  </span>
                  <span className="text-xs text-[#1F2937]/70 mt-1 block">
                    {copy.statsLabels.livestock}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAF9F6] border border-[#1B4332]/12 p-4 text-center">
                  <span className="block text-xl sm:text-2xl font-bold text-[#1B4332] tabular-nums">
                    {formatLocalizedNumber(inquiries.length, language)}
                  </span>
                  <span className="text-xs text-[#1F2937]/70 mt-1 block">
                    {copy.statsLabels.inquiries}
                  </span>
                </div>
              </div>

              {resetNotice && (
                <div className="flex items-center gap-2 rounded-lg bg-[#1B4332]/8 border border-[#1B4332]/15 px-4 py-3 text-xs sm:text-sm font-medium text-[#1B4332]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.resetSuccessMsg}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1B4332]/10">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#1B4332]/25 text-xs sm:text-sm font-semibold text-[#1B4332] hover:bg-[#1B4332]/5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{copy.resetDataBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={logoutAdmin}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-xs sm:text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                  <span>{copy.logoutBtn}</span>
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="w-full max-w-md bg-white rounded-2xl border border-[#1B4332]/15 shadow-lg overflow-hidden">
            {/* Brand Header */}
            <div className="bg-[#1B4332] text-[#FAF9F6] px-6 sm:px-8 py-7">
              <div className="flex items-center gap-3 mb-4">
                <span className="w-10 h-10 rounded-xl bg-[#FAF9F6]/12 border border-[#D4A373]/30 text-[#D4A373] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#D4A373]">{copy.eyebrow}</p>
                  <span className="font-display-en text-lg font-bold tracking-tight">
                    {t.nav.brand}
                  </span>
                </div>
              </div>

              <h1 className="text-2xl font-bold tracking-tight">{copy.title}</h1>
              <p className="text-xs sm:text-sm text-[#FAF9F6]/80 mt-1.5 leading-relaxed">
                {copy.subtitle}
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="admin-email"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] mb-1.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#9C6B3B]" aria-hidden="true" />
                    <span>{copy.emailLabel}</span>
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorKey) setErrorKey(null);
                    }}
                    placeholder={copy.emailPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm text-[#1F2937] font-display-en placeholder:text-[#1F2937]/40 focus:outline-none focus:border-[#1B4332]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] mb-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#9C6B3B]" aria-hidden="true" />
                    <span>{copy.passwordLabel}</span>
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorKey) setErrorKey(null);
                      }}
                      placeholder={copy.passwordPlaceholder}
                      className="w-full pl-3.5 pr-11 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#1B4332]/18 text-sm text-[#1F2937] font-display-en placeholder:text-[#1F2937]/40 focus:outline-none focus:border-[#1B4332]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? copy.hidePassword : copy.showPassword}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[#1F2937]/55 hover:text-[#1B4332] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {errorKey && (
                  <p
                    role="alert"
                    className="text-xs sm:text-sm font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5"
                  >
                    {errorKey === 'empty' ? copy.errorEmpty : copy.errorInvalid}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#1B4332] text-[#FAF9F6] text-sm font-bold hover:bg-[#143326] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
                  <span>{copy.submitBtn}</span>
                </button>
              </form>

              {/* Clean Testing Credentials Hint Box */}
              <div className="rounded-xl bg-[#FAF9F6] border border-[#D4A373]/40 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#1B4332]">{copy.demoHintTitle}</p>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="text-xs font-bold text-[#9C6B3B] hover:text-[#1B4332] underline cursor-pointer"
                  >
                    {copy.fillDemoBtn}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-white rounded-lg border border-[#1B4332]/10 px-3 py-2">
                    <span className="text-[#1F2937]/60 block">{copy.demoEmailLabel}</span>
                    <code className="font-display-en font-semibold text-[#1B4332]">
                      {ADMIN_CREDENTIALS.email}
                    </code>
                  </div>
                  <div className="bg-white rounded-lg border border-[#1B4332]/10 px-3 py-2">
                    <span className="text-[#1F2937]/60 block">{copy.demoPasswordLabel}</span>
                    <code className="font-display-en font-semibold text-[#1B4332]">
                      {ADMIN_CREDENTIALS.password}
                    </code>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#1B4332]/10 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]/65 hover:text-[#1B4332] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.resetDataBtn}</span>
                </button>
              </div>
              {resetNotice && (
                <p className="text-center text-xs font-medium text-[#1B4332]">
                  {copy.resetSuccessMsg}
                </p>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
