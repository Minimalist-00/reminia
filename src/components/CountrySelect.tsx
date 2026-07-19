import React, { useState, useEffect, useRef } from 'react';
import { getFlagEmoji } from '@/utils/country';
import { Icon } from '@/components/Icon';
import { useLanguage } from '@/contexts/LanguageContext';


const COMMON_COUNTRIES = [
  { code: 'JP', name: '日本', enName: 'Japan' },
  { code: 'US', name: 'アメリカ', enName: 'United States America' },
  { code: 'KR', name: '韓国', enName: 'South Korea' },
  { code: 'CN', name: '中国', enName: 'China' },
  { code: 'TW', name: '台湾', enName: 'Taiwan' },
  { code: 'GB', name: 'イギリス', enName: 'United Kingdom UK England' },
  { code: 'FR', name: 'フランス', enName: 'France' },
  { code: 'DE', name: 'ドイツ', enName: 'Germany' },
  { code: 'IT', name: 'イタリア', enName: 'Italy' },
  { code: 'ES', name: 'スペイン', enName: 'Spain' },
  { code: 'CA', name: 'カナダ', enName: 'Canada' },
  { code: 'AU', name: 'オーストラリア', enName: 'Australia' },
  { code: 'NZ', name: 'ニュージーランド', enName: 'New Zealand' },
  { code: 'SG', name: 'シンガポール', enName: 'Singapore' },
  { code: 'MY', name: 'マレーシア', enName: 'Malaysia' },
  { code: 'ID', name: 'インドネシア', enName: 'Indonesia' },
  { code: 'TH', name: 'タイ', enName: 'Thailand' },
  { code: 'VN', name: 'ベトナム', enName: 'Vietnam' },
  { code: 'PH', name: 'フィリピン', enName: 'Philippines' },
  { code: 'IN', name: 'インド', enName: 'India' },
  { code: 'BR', name: 'ブラジル', enName: 'Brazil' },
  { code: 'MX', name: 'メキシコ', enName: 'Mexico' },
  { code: 'RU', name: 'ロシア', enName: 'Russia' },
  { code: 'AE', name: 'アラブ首長国連邦', enName: 'United Arab Emirates UAE' },
  { code: 'SA', name: 'サウジアラビア', enName: 'Saudi Arabia' },
  { code: 'ZA', name: '南アフリカ', enName: 'South Africa' },
  { code: 'EG', name: 'エジプト', enName: 'Egypt' },
  { code: 'TR', name: 'トルコ', enName: 'Turkey' },
  { code: 'AR', name: 'アルゼンチン', enName: 'Argentina' },
  { code: 'CO', name: 'コロンビア', enName: 'Colombia' },
  { code: 'PE', name: 'ペルー', enName: 'Peru' },
  { code: 'CL', name: 'チリ', enName: 'Chile' },
  { code: 'SE', name: 'スウェーデン', enName: 'Sweden' },
  { code: 'NO', name: 'ノルウェー', enName: 'Norway' },
  { code: 'DK', name: 'デンマーク', enName: 'Denmark' },
  { code: 'FI', name: 'フィンランド', enName: 'Finland' },
  { code: 'NL', name: 'オランダ', enName: 'Netherlands' },
  { code: 'BE', name: 'ベルギー', enName: 'Belgium' },
  { code: 'CH', name: 'スイス', enName: 'Switzerland' },
  { code: 'AT', name: 'オーストリア', enName: 'Austria' },
  { code: 'PT', name: 'ポルトガル', enName: 'Portugal' },
  { code: 'GR', name: 'ギリシャ', enName: 'Greece' },
  { code: 'PL', name: 'ポーランド', enName: 'Poland' },
  { code: 'CZ', name: 'チェコ', enName: 'Czech Republic' },
  { code: 'HU', name: 'ハンガリー', enName: 'Hungary' },
  { code: 'RO', name: 'ルーマニア', enName: 'Romania' },
  { code: 'UA', name: 'ウクライナ', enName: 'Ukraine' },
  { code: 'IL', name: 'イスラエル', enName: 'Israel' },
];

type CountrySelectProps = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
};

export const CountrySelect: React.FC<CountrySelectProps> = ({ value, onChange, label = "国籍" }) => {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      const selected = COMMON_COUNTRIES.find(c => c.code === value);
      if (selected) {
        setSearchTerm(language === 'en' ? selected.enName : selected.name);
      } else {
        setSearchTerm(value);
      }
    }
  }, [value, isOpen, language]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        if (isOpen) {
          setIsOpen(false);
          const exactMatch = COMMON_COUNTRIES.find(c => 
            c.name === searchTerm || 
            c.enName.toLowerCase() === searchTerm.toLowerCase() ||
            c.code.toLowerCase() === searchTerm.toLowerCase()
          );
          if (exactMatch) {
            onChange(exactMatch.code);
            setSearchTerm(language === 'en' ? exactMatch.enName : exactMatch.name);
          } else {
            const newCode = searchTerm.toUpperCase().slice(0, 2);
            onChange(newCode);
          }
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, searchTerm, onChange, language]);

  const filtered = COMMON_COUNTRIES.filter(c => 
    c.name.includes(searchTerm) || 
    c.enName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`flex flex-col gap-2 relative w-[100%] ${isOpen ? 'z-[110]' : 'z-10'}`} ref={wrapperRef}>
      <label className="text-sm font-bold">{t(label)}</label>
      <div className="relative">
        <input
          type="text"
          autoComplete="off"
          className="input-field w-[100%] pr-8"
          placeholder={t("国名 (日本語/英語) またはコードを入力")}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            setIsOpen(true);
            setSearchTerm('');
          }}
        />
        <div 
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer p-1"
          onClick={() => {
            if (!isOpen) {
              setSearchTerm('');
            }
            setIsOpen(!isOpen);
          }}
        >
          <Icon name={isOpen ? "arrow_drop_up" : "arrow_drop_down"} />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-10 top-full mt-1 w-full bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-black/5 dark:border-white/10 max-h-60 overflow-y-auto">
          {filtered.length > 0 ? (
            <ul className="py-2">
              {filtered.map(country => (
                <li
                  key={country.code}
                  className="px-4 py-2 hover:bg-primary/10 cursor-pointer flex items-center gap-2 transition-colors"
                  onClick={() => {
                    onChange(country.code);
                    setSearchTerm(language === 'en' ? country.enName : country.name);
                    setIsOpen(false);
                  }}
                >
                  <span className="text-xl leading-none">{getFlagEmoji(country.code)}</span>
                  <span className="font-medium truncate">{language === 'en' ? country.enName : country.name}</span>
                  {language !== 'en' && <span className="text-xs text-gray-500 ml-auto truncate hidden sm:block">{country.enName}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 text-center text-sm text-gray-500">
              {t("見つかりませんでした。")}<br/>
              {language === 'en' 
                ? `Will register as "${searchTerm.toUpperCase().slice(0, 2) || 'Empty'}"`
                : `そのまま「${searchTerm.toUpperCase().slice(0, 2) || '空'}」として登録します。`}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
