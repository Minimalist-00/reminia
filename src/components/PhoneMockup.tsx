'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

interface PhoneMockupProps {
  activeTab?: 'level' | 'memories' | 'tags';
}

export const PhoneMockup: React.FC<PhoneMockupProps> = () => {
  const { t } = useLanguage();

  return (
    <div className="relative mx-auto w-[280px] xs:w-[300px] sm:w-[320px] h-[560px] xs:h-[600px] sm:h-[630px] bg-[#eaf5f0] rounded-[44px] p-3 shadow-[0_20px_50px_-15px_rgba(74,107,101,0.25)] border-[4px] border-[#a0d4c8]/20 select-none overflow-hidden transition-all duration-300">
      
      {/* Dynamic Island / Notch */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-24 h-4 bg-black/10 rounded-full z-30 flex items-center justify-center backdrop-blur-md">
        <div className="w-2.5 h-2.5 bg-black/20 rounded-full" />
      </div>

      {/* Screen Content - Placeholder UI */}
      <div className="w-full h-full bg-white/40 text-[#4A6B65] rounded-[34px] overflow-hidden flex flex-col relative pt-12 pb-3 px-4 border border-white/60 font-sans backdrop-blur-sm">
        
        {/* App Header Mock */}
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#a0d4c8]/20 animate-pulse" />
            <div className="w-24 h-6 rounded-md bg-[#4A6B65]/10 animate-pulse" />
          </div>
        </div>

        {/* Mock Search Bar */}
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center h-10 px-4 bg-white/60 rounded-full shadow-sm">
            <div className="w-40 h-4 rounded bg-[#4A6B65]/10 animate-pulse" />
          </div>
        </div>

        {/* Placeholder Content Area */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
          {/* Mock Cards */}
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white/50 backdrop-blur-md border border-white/50 rounded-[20px] p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#a0d4c8]/10 animate-pulse flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="w-24 h-4 rounded bg-[#4A6B65]/10 animate-pulse" />
                <div className="flex gap-1.5">
                  <div className="w-12 h-3 rounded-full bg-[#a0d4c8]/10 animate-pulse" />
                  <div className="w-16 h-3 rounded-full bg-[#a0d4c8]/10 animate-pulse" />
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-yellow-400/20 animate-pulse flex-shrink-0" />
            </div>
          ))}

          {/* Additional Mock elements */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-square rounded-xl bg-black/5 animate-pulse" />
            ))}
          </div>
        </div>

        {/* Bottom App Navigation Mock */}
        <div className="mt-auto pt-4 border-t border-black/5 flex justify-around">
          <div className="w-8 h-8 rounded-full bg-[#4A6B65]/20 animate-pulse" />
          <div className="w-8 h-8 rounded-full bg-[#4A6B65]/10 animate-pulse" />
          <div className="w-8 h-8 rounded-full bg-[#4A6B65]/10 animate-pulse" />
        </div>
      </div>
    </div>
  );
};

