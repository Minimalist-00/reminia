'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PhoneMockup } from './PhoneMockup';
import { useLanguage } from '@/contexts/LanguageContext';

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

export const LandingPage: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [activeTab, setActiveTab] = useState<'level' | 'memories' | 'tags'>('level');

  return (
    <div className="min-h-screen bg-[#eaf5f0] text-[#4A6B65] selection:bg-[#a0d4c8]/40 selection:text-[#4A6B65] overflow-hidden font-sans pb-16">
      
      {/* Hero Section */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 pt-16 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          
          <div className="inline-flex items-center gap-2">
            <img src="/icon.png" alt="Reminia Logo" className="w-12 h-12 rounded-xl shadow-sm" />
            <span className="font-extrabold text-2xl tracking-tight text-[#4A6B65]">
              Reminia{language === 'ja' && '（レミニア）'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4A6B65] tracking-tight leading-[1.4]">
            {t('出会った人との特別な思い出を、')}<br />
            {t('あなただけの場所にストックする。')}
          </h1>

          <p className="text-sm sm:text-base text-[#4A6B65]/80 max-w-lg mx-auto lg:mx-0 leading-loose font-medium">
            {t('SNSの喧騒から離れ、人生の旅路で出会った人との特別な思い出に、自分一人で浸って温かい気持ちになれる「自分だけの場所」です🙌✨')}
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <Link
              href="/signup"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#a0d4c8] hover:bg-[#8bc2b5] text-[#4A6B65] font-extrabold text-base shadow-sm hover:shadow transition-all text-center"
            >
              {t('使ってみる')}
            </Link>
            
            {/* Cool Language Switcher */}
            <div className="flex items-center bg-black/5 p-1 rounded-full w-fit mt-4 sm:mt-0">
              <button
                onClick={() => setLanguage('ja')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  language === 'ja'
                    ? 'bg-white text-[#4A6B65] shadow-sm'
                    : 'text-[#4A6B65]/50 hover:text-[#4A6B65]'
                }`}
              >
                JA
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  language === 'en'
                    ? 'bg-white text-[#4A6B65] shadow-sm'
                    : 'text-[#4A6B65]/50 hover:text-[#4A6B65]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col items-center lg:items-start gap-4">
            <div className="flex items-center gap-3">
              <div className="h-[1px] w-6 bg-[#4A6B65]/20"></div>
              <span className="text-[10px] font-extrabold text-[#4A6B65]/50 uppercase tracking-widest">Official SNS</span>
              <div className="h-[1px] w-6 bg-[#4A6B65]/20"></div>
            </div>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <a href="https://www.instagram.com/reminia_jp/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/60 hover:bg-white border border-white hover:border-[#4A6B65]/10 text-[#4A6B65] text-xs font-bold transition-all shadow-sm hover:shadow">
                <InstagramIcon />
                <span>@reminia_jp <span className="opacity-60 ml-1">(JA)</span></span>
              </a>
              <a href="https://www.instagram.com/reminia_en/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/60 hover:bg-white border border-white hover:border-[#4A6B65]/10 text-[#4A6B65] text-xs font-bold transition-all shadow-sm hover:shadow">
                <InstagramIcon />
                <span>@reminia_en <span className="opacity-60 ml-1">(EN)</span></span>
              </a>
            </div>
          </div>
        </div>

        {/* Hero Visual Mockup */}
        <div className="lg:col-span-5 flex justify-center">
          <PhoneMockup activeTab={activeTab} />
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 pt-12 pb-6 text-center text-xs text-[#4A6B65]/50 font-medium">
        <p>© {new Date().getFullYear()} Reminia. All rights reserved.</p>
      </footer>
    </div>
  );
};
