import React, { useState, useMemo } from 'react';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Database } from '@/types/database.types';
import { useLanguage } from '@/contexts/LanguageContext';
import { getFlagEmoji } from '@/utils/country';

type Person = Database['public']['Tables']['people']['Row'];

interface MultiPersonSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  people: Person[];
  selectedPersonIds: string[];
  onSelectComplete: (selectedIds: string[]) => void;
}

export function MultiPersonSelectModal({
  isOpen,
  onClose,
  people,
  selectedPersonIds,
  onSelectComplete,
}: MultiPersonSelectModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [tempSelectedIds, setTempSelectedIds] = useState<string[]>([]);
  const { t } = useLanguage();

  // モーダルが開かれたときに、親から渡された選択状態を初期化
  React.useEffect(() => {
    if (isOpen) {
      setTempSelectedIds(selectedPersonIds);
      setSearchQuery('');
    }
  }, [isOpen, selectedPersonIds]);

  const filteredPeople = useMemo(() => {
    const filtered = people.filter((person) => {
      const name = person.name || 'Unknown';
      return name.toLowerCase().includes(searchQuery.toLowerCase());
    });

    // 検索完全一致を最優先、次に選択済みの人を上にソート
    return filtered.sort((a, b) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const aName = (a.name || 'Unknown').toLowerCase();
        const bName = (b.name || 'Unknown').toLowerCase();
        const aExactMatch = aName === q;
        const bExactMatch = bName === q;
        
        if (aExactMatch && !bExactMatch) return -1;
        if (!aExactMatch && bExactMatch) return 1;
      }

      const aSelected = tempSelectedIds.includes(a.id);
      const bSelected = tempSelectedIds.includes(b.id);
      if (aSelected && !bSelected) return -1;
      if (!aSelected && bSelected) return 1;
      return 0;
    });
  }, [people, searchQuery, tempSelectedIds]);

  const handleTogglePerson = (personId: string) => {
    setTempSelectedIds((prev) =>
      prev.includes(personId)
        ? prev.filter((id) => id !== personId)
        : [...prev, personId]
    );
  };

  const handleComplete = () => {
    onSelectComplete(tempSelectedIds);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 pt-[10dvh] sm:pt-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-md max-h-[80dvh] sm:max-h-[85dvh] rounded-3xl shadow-xl flex flex-col border border-black/5 dark:border-white/10 animate-in zoom-in-95">
        
        {/* ヘッダー */}
        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10">
          <h2 className="text-lg font-bold">{t('誰との思い出ですか？')}</h2>
          <button
            onClick={onClose}
            className="btn-icon"
          >
            <Icon name="close" />
          </button>
        </div>

        {/* 検索バー */}
        <div className="p-4 border-b border-black/5 dark:border-white/10">
          <div className="relative">
            <Input
              placeholder={t('名前で検索...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="!pl-10 !py-2 !h-10 text-sm !bg-black/5 dark:!bg-white/10 !border !border-black/10 dark:!border-white/10"
              rightElement={
                searchQuery ? (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-foreground/50 hover:text-foreground/80 bg-black/5 dark:bg-white/10 rounded-full p-0.5 flex items-center justify-center transition-colors"
                  >
                    <Icon name="close" size={14} />
                  </button>
                ) : undefined
              }
            />
            <Icon
              name="search"
              size={20}
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-foreground/50"
            />
          </div>
        </div>

        {/* リスト */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredPeople.length === 0 && !searchQuery ? (
            <div className="p-8 text-center text-foreground/50 text-sm font-bold">
              {t('見つかりませんでした')}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {/* 「自分のみ」オプション */}
              {!searchQuery && (
                <div
                  onClick={() => setTempSelectedIds([])}
                  onPointerDown={(e) => e.preventDefault()}
                  className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-colors ${
                    tempSelectedIds.length === 0
                      ? 'bg-primary/20 dark:bg-primary/30'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-primary/20 flex-shrink-0 flex items-center justify-center">
                    <Icon name="person" className="text-primary opacity-70" />
                  </div>
                  <div className="flex-1 font-bold truncate">
                    {t('自分のみ')}
                  </div>
                  <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                    {tempSelectedIds.length === 0 ? (
                      <Icon name="check_circle" className="text-primary" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-foreground/20" />
                    )}
                  </div>
                </div>
              )}

              {filteredPeople.map((person) => {
                const isSelected = tempSelectedIds.includes(person.id);
                return (
                  <div
                    key={person.id}
                    onClick={() => handleTogglePerson(person.id)}
                    onPointerDown={(e) => e.preventDefault()}
                    className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary/20 dark:bg-primary/30'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-primary/20 flex-shrink-0 flex items-center justify-center">
                      {person.avatar_url ? (
                        <img
                          src={person.avatar_url}
                          alt={person.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Icon name="person" className="text-primary opacity-70" />
                      )}
                    </div>
                    <div className="flex-1 font-bold truncate">
                      {person.country_code && (
                        <span className="mr-1" title={person.country_code}>
                          {getFlagEmoji(person.country_code)}
                        </span>
                      )}
                      {person.name || 'Unknown'}
                    </div>
                    <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                      {isSelected && (
                        <Icon name="check_circle" className="text-primary" />
                      )}
                      {!isSelected && (
                        <div className="w-5 h-5 rounded-full border-2 border-foreground/20" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* フッター */}
        <div className="p-4 border-t border-black/5 dark:border-white/10">
          <Button onClick={handleComplete} className="w-full py-3">
            {tempSelectedIds.length > 0
              ? `${tempSelectedIds.length}${t('人を選択して決定')}`
              : t('誰も選択せずに決定')}
          </Button>
        </div>

      </div>
    </div>
  );
}
