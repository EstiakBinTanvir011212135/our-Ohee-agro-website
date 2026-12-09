import React from 'react';
import { Calculator, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import QurbaniCalculatorWidget from '../features/QurbaniCalculatorWidget';

export default function CalculatorPage() {
  const { language, t } = useLanguage();
  const copy = t.qurbaniCalculator;

  return (
    <main className="min-h-screen bg-[#FAFAFA] pb-20 text-[#111827]">
      {/* Editorial Header */}
      <section className="bg-white text-[#111827] py-12 lg:py-16 border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs sm:text-sm font-semibold text-[#143D29] tracking-wider uppercase mb-2 inline-flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#143D29]" aria-hidden="true" />
            <span>{copy.eyebrow}</span>
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111827] mb-4">
            {copy.title}
          </h1>
          <p className="text-sm sm:text-base text-[#4B5563] max-w-3xl leading-relaxed mb-6">
            {copy.subtitle}
          </p>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-100 text-xs sm:text-sm font-semibold text-[#143D29]">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#143D29]" aria-hidden="true" />
            <span>
              {language === 'bn'
                ? 'ডিজিটাল ওজন স্কেল অনুযায়ী লাইভ হিসাব ও ইসলামিক ৩-ভাগা সুন্নাহ বণ্টন'
                : 'Live Digital Scale Estimation & Islamic 3-Way Sunnah Meat Allocation'}
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Calculator Body */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <QurbaniCalculatorWidget showCatalogPicker={true} />
      </section>
    </main>
  );
}
