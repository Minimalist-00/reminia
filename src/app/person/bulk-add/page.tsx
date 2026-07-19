"use client";

import React, { useState } from 'react';
import { useRecentTags } from '@/hooks/useRecentTags';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { mutate } from 'swr';
import { Input } from '@/components/Input';
import { Textarea } from '@/components/Textarea';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { PageContainer } from '@/components/PageContainer';
import { supabase } from '@/utils/supabase/client';
import { parsePeopleBulk } from '@/app/actions/parsePeopleBulk';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { PersonFormFields, PersonFormData } from '@/components/PersonFormFields';

export default function BulkAddPersonPage() {
  const router = useRouter();
  const { t } = useLanguage();
  
  // 入力用
  const [bulkText, setBulkText] = useState('');
  const [defaultTagsInput, setDefaultTagsInput] = useState('');
  const recentTags = useRecentTags(5);
  
  // 解析結果用
  const [parsedList, setParsedList] = useState<PersonFormData[]>([]);
  const [tagInputs, setTagInputs] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAnalyze = async () => {
    if (!bulkText.trim() || isAnalyzing) return;
    
    setIsAnalyzing(true);
    try {
      const results = await parsePeopleBulk(bulkText);
      if (results && results.length > 0) {
        // デフォルトタグを設定してステートに入れる
        const initialTags = defaultTagsInput.split(',').map(t => t.trim()).filter(Boolean);
        const mapped: PersonFormData[] = results.map(p => ({
          name: p.name || '',
          country: p.country_code || 'JP',
          closeness: p.closeness || 'none',
          gender: p.gender || '',
          metAt: p.met_at || '',
          contactModes: p.contact_modes || [],
          ageInfo: p.ageInfoText || '',
          memo: p.memo || '',
          tags: [...initialTags],
          avatarUrl: ''
        }));
        setParsedList(mapped);
        setTagInputs(new Array(mapped.length).fill(''));
        toast.success(t('成功'), { description: `${results.length}${t('人のデータをパースしました。内容を確認・編集してください。')}` });
      } else {
        toast.error(t('エラー'), { description: t('データの抽出に失敗しました。フォーマットを確認してください。') });
      }
    } catch (error) {
      console.error(error);
      toast.error(t('エラー'), { description: t('解析中にエラーが発生しました。') });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdatePerson = (index: number, data: PersonFormData) => {
    setParsedList(prev => {
      const newList = [...prev];
      newList[index] = data;
      return newList;
    });
  };

  const handleUpdateTagInput = (index: number, val: string) => {
    setTagInputs(prev => {
      const newInputs = [...prev];
      newInputs[index] = val;
      return newInputs;
    });
  };

  const handleRemovePerson = (index: number) => {
    setParsedList(prev => prev.filter((_, idx) => idx !== index));
    setTagInputs(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveAll = async () => {
    if (parsedList.length === 0 || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      const now = new Date();
      const recordsToInsert = parsedList.map((p, index) => {
        // 上の方が古い、下の方が新しい (top is older, bottom is newer)
        // Set created_at sequentially so the order is preserved when sorting by created_at DESC
        const createdAt = new Date(now.getTime() - (parsedList.length - 1 - index) * 1000).toISOString();
        return {
          name: p.name.trim(),
          country_code: p.country || null,
          closeness: p.closeness,
          gender: p.gender || null,
          met_at: p.metAt || null,
          contact_modes: p.contactModes.length > 0 ? p.contactModes : null,
          age_raw: p.ageInfo.trim() || null,
          memo: p.memo.trim() || null,
          tags: p.tags,
          created_at: createdAt,
          custom_order: new Date(createdAt).getTime()
        };
      });

      const { data, error } = await supabase
        .from('people')
        .insert(recordsToInsert)
        .select();

      if (error) {
        setIsSubmitting(false);
        console.error('Error batch inserting people:', error.message || error);
        toast.error(t('エラー'), { description: error.message || t('保存に失敗しました。') });
        return;
      }

      // 非同期で年齢をパースする
      if (data) {
        data.forEach(person => {
          const original = parsedList.find(p => p.name.trim() === person.name);
          if (original && original.ageInfo.trim()) {
            fetch('/api/parse-age', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ personId: person.id, ageRawText: original.ageInfo.trim() })
            }).catch(err => console.error('Background AI parsing failed:', err));
          }
        });
      }

      // SWRキャッシュの即時更新
      mutate('people', (currentPeople: any) => {
        if (!currentPeople || !Array.isArray(currentPeople)) return undefined;
        return [...(data || []), ...currentPeople];
      });
      
      // 確実に再フェッチさせる
      mutate('people');

      toast.success(t('成功'), { description: `${parsedList.length}${t('人の追加に成功しました！')}` });
      router.push('/');
    } catch (e) {
      setIsSubmitting(false);
      console.error(e);
      toast.error(t('エラー'), { description: t('保存処理中にエラーが発生しました。') });
    }
  };

  return (
    <PageContainer title={t('人物の一括追加')} backHref="/">
      {isSubmitting && (
        <div className="fixed inset-0 z-[9999] bg-white/30 dark:bg-black/30 cursor-wait backdrop-blur-[1px]" />
      )}

      {/* タブナビゲーション */}
      <div className="flex bg-foreground/5 p-1 rounded-full mb-2 max-w-sm mx-auto w-full">
        <Link href="/person/add" className="flex-1 flex items-center justify-center py-2 px-2 text-center text-sm font-bold rounded-full hover:opacity-80 transition-opacity whitespace-nowrap">
          {t('単体追加')}
        </Link>
        <div className="flex-1 flex items-center justify-center py-2 px-2 text-center text-sm font-bold rounded-full bg-white dark:bg-gray-800 text-foreground shadow-sm whitespace-nowrap">
          {t('一括追加')}
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {parsedList.length === 0 ? (
          <Card noHover>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 mb-2 text-primary">
                <Icon name="auto_awesome" size={24} />
                <h2 className="text-lg font-bold">{t('なぐり書きリストから一括登録')}</h2>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                {t('複数行のテキストを貼り付けると、AIが名前、国籍、親密度（☆の数）、年齢、メモなどを一度にパースしてリスト化します。')}
              </p>
              
              <Textarea 
                label={t('人物リスト')} 
                placeholder={t('【入力フォーマットの例】\nアキラ / 28歳 / 男性 / 日本 / ☆☆ / バーテンダーをしている / 2023年夏\nソフィア / 32歳 / 女性 / イタリア / ☆☆☆ / デザイナーで話がとても合う / 去年の冬\nジェームス / 25歳 / 男性 / アメリカ / ☆ / 旅行中に偶然出会った / 2022年')}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                rows={8}
                className="font-mono text-sm leading-relaxed"
              />

              <div className="flex flex-col gap-1">
                <Input 
                  label={t('一括適用するタグ (カンマ区切り)')} 
                  placeholder={t('例: フィリピン留学, 友達')} 
                  value={defaultTagsInput}
                  onChange={(e) => setDefaultTagsInput(e.target.value)}
                />
                {recentTags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-1">
                    <span className="text-xs text-gray-500 my-auto">{t('最近:')}</span>
                    {recentTags.map(tag => {
                      const currentTags = defaultTagsInput.split(',').map(t => t.trim()).filter(Boolean);
                      const alreadyAdded = currentTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => {
                            if (!alreadyAdded) {
                              const current = defaultTagsInput.split(',').map(t => t.trim()).filter(Boolean);
                              setDefaultTagsInput([...current, tag].join(', '));
                            }
                          }}
                          className={`text-xs px-2 py-1 rounded-full transition-colors ${
                            alreadyAdded
                              ? 'bg-gray-100 dark:bg-gray-800 opacity-40 cursor-default'
                              : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <Button 
                type="button" 
                onClick={handleAnalyze} 
                disabled={isAnalyzing || !bulkText.trim()}
                className="mt-2 w-full py-4 text-base flex justify-center items-center"
              >
                {isAnalyzing ? (
                  <><Icon name="sync" className="animate-spin mr-2" />{t('AI解析中...')}</>
                ) : (
                  <><Icon name="auto_awesome" className="mr-2" />{t('AIで一括パースする')}</>
                )}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{t('解析結果の確認・編集')} ({parsedList.length}{t('人')})</h2>
              <Button 
                variant="icon" 
                className="text-red-500 hover:bg-red-500/10 rounded-full"
                onClick={() => {
                  setParsedList([]);
                  setTagInputs([]);
                }}
                title={t('やり直す')}
              >
                <Icon name="restart_alt" />
              </Button>
            </div>

            <div className="flex flex-col gap-4">
              {parsedList.map((person, index) => (
                <Card key={index} className="relative !p-5">
                  <button 
                    type="button" 
                    onClick={() => handleRemovePerson(index)} 
                    className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors p-1 z-10"
                    title={t('この人物を削除')}
                  >
                    <Icon name="delete" size={20} />
                  </button>

                  <div className="text-xs font-bold text-gray-400 mb-3">#{index + 1} {t('人目')}</div>

                  <PersonFormFields 
                    data={person}
                    onChange={(data) => handleUpdatePerson(index, data)}
                    tagInput={tagInputs[index] || ''}
                    onTagInputChange={(val) => handleUpdateTagInput(index, val)}
                    hideAvatar={true}
                  />
                </Card>
              ))}
            </div>

            <div className="flex gap-4 mt-6">
              <Button 
                type="button" 
                className="flex-1 py-4 text-lg bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600" 
                onClick={() => {
                  setParsedList([]);
                  setTagInputs([]);
                }}
                disabled={isSubmitting}
              >
                {t('キャンセル')}
              </Button>
              <Button 
                type="button" 
                className="flex-1 py-4 text-lg" 
                onClick={handleSaveAll}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <><Icon name="sync" className="animate-spin mr-2" />{t('保存中...')}</>
                ) : (
                  <><Icon name="save" className="mr-2" />{t('一括保存して終了')}</>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
