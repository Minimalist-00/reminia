import React, { useState, useRef, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
}

export function DatePicker({ value, onChange }: DatePickerProps) {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  
  const parseDate = (val: string) => {
    if (!val) return new Date();
    const parsed = new Date(val.replace(/-/g, '/'));
    if (isNaN(parsed.getTime())) return new Date();
    return parsed;
  };

  const [viewDate, setViewDate] = useState<Date>(parseDate(value));
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && value) {
      setViewDate(parseDate(value));
    }
  }, [isOpen, value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const handlePrevYear = () => setViewDate(new Date(year - 1, month, 1));
  const handleNextYear = () => setViewDate(new Date(year + 1, month, 1));

  const handlePrevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setViewDate(new Date(year, month + 1, 1));

  const handleDateSelect = (y: number, m: number, d: number) => {
    const selectedDate = new Date(y, m, d);
    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const dd = String(selectedDate.getDate()).padStart(2, '0');
    onChange(`${yyyy}/${mm}/${dd}`);
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setIsOpen(false);
  };

  const handleToday = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    onChange(`${yyyy}/${mm}/${dd}`);
    setIsOpen(false);
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  
  const days = [];
  const prevMonthDays = getDaysInMonth(year, month - 1);
  for (let i = 0; i < firstDay; i++) {
    const d = prevMonthDays - firstDay + i + 1;
    days.push(
      <button
        key={`prev-${i}`}
        type="button"
        onClick={() => {
          setViewDate(new Date(year, month - 1, 1));
          handleDateSelect(year, month - 1, d);
        }}
        className="w-8 h-8 flex items-center justify-center rounded-full text-foreground opacity-30 hover:opacity-100 text-sm hover:bg-foreground/5 transition-all cursor-pointer"
      >
        {d}
      </button>
    );
  }
  
  const selectedParsed = value ? parseDate(value) : null;
  const isSelected = (d: number) => {
    return selectedParsed && selectedParsed.getFullYear() === year && selectedParsed.getMonth() === month && selectedParsed.getDate() === d;
  };
  
  const isToday = (d: number) => {
    const today = new Date();
    return today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;
  };

  for (let d = 1; d <= daysInMonth; d++) {
    const selected = isSelected(d);
    const today = isToday(d);
    days.push(
      <button
        key={`day-${d}`}
        type="button"
        onClick={() => handleDateSelect(year, month, d)}
        className={`w-8 h-8 flex items-center justify-center rounded-full text-sm transition-colors cursor-pointer ${
          selected 
            ? 'bg-primary text-primary-foreground font-bold' 
            : today 
              ? 'bg-foreground/10 font-bold hover:bg-foreground/20' 
              : 'hover:bg-foreground/10'
        }`}
      >
        {d}
      </button>
    );
  }

  // Next month padding to keep grid height consistent (optional but nice)
  const remainingCells = 42 - days.length; // 6 rows * 7 days
  for (let i = 1; i <= remainingCells; i++) {
    days.push(
      <button
        key={`next-${i}`}
        type="button"
        onClick={() => {
          setViewDate(new Date(year, month + 1, 1));
          handleDateSelect(year, month + 1, i);
        }}
        className="w-8 h-8 flex items-center justify-center rounded-full text-foreground opacity-30 hover:opacity-100 text-sm hover:bg-foreground/5 transition-all cursor-pointer"
      >
        {i}
      </button>
    );
  }

  // Weekdays - localized
  const weekDays = language === 'en' 
    ? ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
    : [t('日'), t('月'), t('火'), t('水'), t('木'), t('金'), t('土')];

  return (
    <div className="relative" ref={popoverRef}>
      <div 
        className="relative flex items-center justify-center w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name="calendar_today" size={20} className="text-gray-500 pointer-events-none" />
      </div>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 z-50 p-4 bg-white dark:bg-[#1a1a1a] rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.4)] border border-gray-200 dark:border-gray-800 w-[280px]">
          <div className="flex justify-between items-center mb-4">
            <div className="flex">
              <button 
                type="button"
                onClick={handlePrevYear}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-foreground/5 transition-colors cursor-pointer"
              >
                <Icon name="keyboard_double_arrow_left" size={20} />
              </button>
              <button 
                type="button"
                onClick={handlePrevMonth}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-foreground/5 transition-colors cursor-pointer"
              >
                <Icon name="chevron_left" size={20} />
              </button>
            </div>
            <div className="font-bold text-sm">
              {language === 'en' 
                ? `${new Date(year, month).toLocaleString('en-US', { month: 'short' })} ${year}`
                : `${year}年 ${month + 1}月`}
            </div>
            <div className="flex">
              <button 
                type="button"
                onClick={handleNextMonth}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-foreground/5 transition-colors cursor-pointer"
              >
                <Icon name="chevron_right" size={20} />
              </button>
              <button 
                type="button"
                onClick={handleNextYear}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-foreground/5 transition-colors cursor-pointer"
              >
                <Icon name="keyboard_double_arrow_right" size={20} />
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-7 gap-1 mb-2 text-center text-[10px] font-bold text-foreground/50 uppercase">
            {weekDays.map((wd, i) => <div key={i}>{wd}</div>)}
          </div>
          
          <div className="grid grid-cols-7 gap-1 place-items-center">
            {days}
          </div>
          
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <button 
              type="button" 
              onClick={handleClear}
              className="text-xs text-foreground/60 hover:text-foreground font-medium px-3 py-1.5 rounded-lg hover:bg-foreground/5 transition-colors cursor-pointer"
            >
              {t('クリア')}
            </button>
            <button 
              type="button" 
              onClick={handleToday}
              className="text-xs text-primary hover:text-primary-hover font-bold px-3 py-1.5 rounded-lg hover:bg-primary/10 transition-colors cursor-pointer"
            >
              {t('今日')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
