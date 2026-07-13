"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/Button';

interface YearMonthPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialYearMonth: string; // "YYYY-MM" format or ""
  onSelect: (yearMonth: string) => void;
}

export function YearMonthPickerModal({ isOpen, onClose, initialYearMonth, onSelect }: YearMonthPickerModalProps) {
  const { t, language } = useLanguage();
  
  // Parse initial values
  const currentYear = new Date().getFullYear();
  const defaultYear = initialYearMonth ? parseInt(initialYearMonth.split('-')[0], 10) : currentYear;
  const defaultMonth = initialYearMonth ? parseInt(initialYearMonth.split('-')[1], 10) : new Date().getMonth() + 1;

  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);

  const yearScrollRef = useRef<HTMLDivElement>(null);
  const monthScrollRef = useRef<HTMLDivElement>(null);

  // Generate lists
  const startYear = 1970;
  const endYear = currentYear + 10;
  const years = React.useMemo(() => Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i), [startYear, endYear]);
  const months = React.useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);

  const ITEM_HEIGHT = 40; // 40px height per item
  
  const hasInitialized = useRef(false);

  // Set initial scroll positions when opened
  useEffect(() => {
    if (isOpen) {
      if (!hasInitialized.current) {
        setSelectedYear(defaultYear);
        setSelectedMonth(defaultMonth);
        
        // Delay scrolling to ensure DOM is ready and visible
        setTimeout(() => {
          if (yearScrollRef.current) {
            const yearIndex = years.indexOf(defaultYear);
            if (yearIndex !== -1) {
              yearScrollRef.current.scrollTop = yearIndex * ITEM_HEIGHT;
            }
          }
          if (monthScrollRef.current) {
            const monthIndex = months.indexOf(defaultMonth);
            if (monthIndex !== -1) {
              monthScrollRef.current.scrollTop = monthIndex * ITEM_HEIGHT;
            }
          }
        }, 50);
        hasInitialized.current = true;
      }
    } else {
      hasInitialized.current = false;
    }
  }, [isOpen, defaultYear, defaultMonth, years, months]);

  const isScrollingRef = useRef(false);

  const handleYearScroll = () => {
    if (!yearScrollRef.current || isScrollingRef.current) return;
    const index = Math.round(yearScrollRef.current.scrollTop / ITEM_HEIGHT);
    if (years[index] && years[index] !== selectedYear) {
      setSelectedYear(years[index]);
    }
  };

  const handleMonthScroll = () => {
    if (!monthScrollRef.current || isScrollingRef.current) return;
    const index = Math.round(monthScrollRef.current.scrollTop / ITEM_HEIGHT);
    if (months[index] && months[index] !== selectedMonth) {
      setSelectedMonth(months[index]);
    }
  };

  const handleYearClick = (year: number, index: number) => {
    setSelectedYear(year);
    if (yearScrollRef.current) {
      isScrollingRef.current = true;
      yearScrollRef.current.style.scrollSnapType = 'none';
      yearScrollRef.current.scrollTo({ top: index * ITEM_HEIGHT, behavior: 'smooth' });
      setTimeout(() => { 
        if (yearScrollRef.current) yearScrollRef.current.style.scrollSnapType = '';
        isScrollingRef.current = false; 
      }, 500);
    }
  };

  const handleMonthClick = (month: number, index: number) => {
    setSelectedMonth(month);
    if (monthScrollRef.current) {
      isScrollingRef.current = true;
      monthScrollRef.current.style.scrollSnapType = 'none';
      monthScrollRef.current.scrollTo({ top: index * ITEM_HEIGHT, behavior: 'smooth' });
      setTimeout(() => { 
        if (monthScrollRef.current) monthScrollRef.current.style.scrollSnapType = '';
        isScrollingRef.current = false; 
      }, 500);
    }
  };

  const handleApply = () => {
    const formattedMonth = selectedMonth.toString().padStart(2, '0');
    onSelect(`${selectedYear}-${formattedMonth}`);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white dark:bg-[#1a1a1a] rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 fade-in duration-200">
        <div className="p-4 border-b border-black/10 dark:border-white/10 text-center">
          <h3 className="font-bold text-lg">{t('時期を選択')}</h3>
        </div>
        
        <div className="p-6">
          <div className="flex h-48 relative bg-[var(--filter-bg)] rounded-xl border border-black/10 dark:border-white/10 overflow-hidden">
            {/* Highlight center row */}
            <div className="absolute top-1/2 left-0 right-0 h-[40px] -translate-y-1/2 bg-black/5 dark:bg-white/10 border-y border-black/10 dark:border-white/10 pointer-events-none" />
            
            {/* Year Column */}
            <div 
              ref={yearScrollRef}
              className="flex-1 overflow-y-auto snap-y snap-mandatory relative py-[76px] scrollbar-none" 
              style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}
              onScroll={handleYearScroll}
            >
              {years.map((year, index) => (
                <div 
                  key={year} 
                  className="w-full h-[40px] flex items-center justify-center snap-center cursor-pointer select-none transition-all duration-200"
                  onClick={() => handleYearClick(year, index)}
                >
                  <span className={`transition-all duration-200 ${year === selectedYear ? "font-bold text-xl text-primary" : "text-foreground/50 text-sm"}`}>
                    {language === 'en' ? year : `${year}年`}
                  </span>
                </div>
              ))}
            </div>

            {/* Month Column */}
            <div 
              ref={monthScrollRef}
              className="flex-1 overflow-y-auto snap-y snap-mandatory relative py-[76px] scrollbar-none" 
              style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}
              onScroll={handleMonthScroll}
            >
              {months.map((month, index) => (
                <div 
                  key={month} 
                  className="w-full h-[40px] flex items-center justify-center snap-center cursor-pointer select-none transition-all duration-200"
                  onClick={() => handleMonthClick(month, index)}
                >
                  <span className={`transition-all duration-200 ${month === selectedMonth ? "font-bold text-xl text-primary" : "text-foreground/50 text-sm"}`}>
                    {language === 'en' ? t(`${month}月`) : `${month}月`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-3 bg-black/5 dark:bg-white/5 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
          <button 
            type="button" 
            onClick={() => { onSelect(''); onClose(); }} 
            className="px-3 py-2 text-sm font-bold text-foreground/60 hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors"
          >
            {t('クリア')}
          </button>
          <div className="flex items-center gap-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-3 py-2 text-sm font-bold text-foreground/60 hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors"
            >
              {t('キャンセル')}
            </button>
            <Button variant="primary" onClick={handleApply} className="!px-6 !py-2 !text-sm !font-bold rounded-lg shadow-sm">
              {t('決定')}
            </Button>
          </div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .scrollbar-none::-webkit-scrollbar {
          display: none;
        }
      `}} />
    </div>
  );
}
