"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { mutate } from 'swr';
import { Input } from '@/components/Input';
import { Textarea } from '@/components/Textarea';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { CountrySelect } from '@/components/CountrySelect';
import { supabase } from '@/utils/supabase/client';
import { Database } from '@/types/database.types';
import { parsePeopleBulk, BulkParsedPerson } from '@/app/actions/parsePeopleBulk';
import { showAlert } from '@/utils/alert';

type ClosenessLevel = Database['public']['Enums']['closeness_level'];
type GenderType = Database['public']['Enums']['gender_type'];

export default function BulkAddPersonPage() {
  const router = useRouter();
  
  // 入力用
  const [bulkText, setBulkText] = useState('');
  const [defaultTagsInput, setDefaultTagsInput] = useState('フィリピン留学');
  
  // 解析結果用
  const [parsedList, setParsedList] = useState<(BulkParsedPerson & { tags: string[] })[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAnalyze = async () => {
    if (!bulkText.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const results = await parsePeopleBulk(bulkText);
      if (results && results.length > 0) {
        // デフォルトタグを設定してステートに入れる
        const initialTags = defaultTagsInput.split(',').map(t => t.trim()).filter(Boolean);
        const mapped = results.map(p => ({
          ...p,
          tags: initialTags
        }));
        setParsedList(mapped);
        showAlert('成功', `${results.length}人のデータをパースしました。内容を確認・編集してください。`, 'success');
      } else {
        showAlert('エラー', 'データの抽出に失敗しました。フォーマットを確認してください。', 'error');
      }
    } catch (error) {
      console.error(error);
      showAlert('エラー', '解析中にエラーが発生しました。', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateField = (index: number, field: keyof BulkParsedPerson | 'tags', value: any) => {
    setParsedList(prev => prev.map((item, idx) => {
      if (idx === index) {
        return {
          ...item,
          [field]: value
        };
      }
      return item;
    }));
  };

  const handleRemovePerson = (index: number) => {
    setParsedList(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveAll = async () => {
    if (parsedList.length === 0) return;
    
    setIsSubmitting(true);
    try {
      const recordsToInsert = parsedList.map(p => ({
        name: p.name.trim(),
        country_code: p.country_code || null,
        closeness: p.closeness,
        gender: p.gender || null,
        birth_year: p.birth_year,
        memo: p.memo.trim() || null,
        tags: p.tags
      }));

      const { data, error } = await supabase
        .from('people')
        .insert(recordsToInsert)
        .select();

      if (error) {
        console.error('Error batch inserting people:', error);
        showAlert('エラー', '保存に失敗しました。', 'error');
        return;
      }

      // SWRキャッシュの即時更新
      mutate('people', (currentPeople: any) => {
        if (!Array.isArray(currentPeople)) return data;
        return [...(data || []), ...currentPeople];
      });

      showAlert('成功', `${parsedList.length}人の追加に成功しました！`, 'success');
      router.push('/');
    } catch (e) {
      console.error(e);
      showAlert('エラー', '保存処理中にエラーが発生しました。', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex-1 p-6 relative pb-24">
      <header className="sticky top-0 z-50 flex items-center justify-between bg-background/80 backdrop-blur-md pt-6 pb-4 -mt-6 -mx-6 px-6 mb-6 border-b border-foreground/5 shadow-sm">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center justify-center w-10 h-10 -ml-2">
            <Button variant="icon" className="w-10 h-10 !p-0">
              <Icon name="arrow_back" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold">人物の一括追加</h1>
        </div>
      </header>

      {/* タブナビゲーション */}
      <div className="flex bg-foreground/5 p-1 rounded-full mb-6 max-w-sm mx-auto">
        <Link href="/person/add" className="flex-1 py-2 text-center text-sm font-bold rounded-full hover:opacity-80 transition-opacity">
          単体追加
        </Link>
        <div className="flex-1 py-2 text-center text-sm font-bold rounded-full bg-white dark:bg-gray-800 text-foreground shadow-sm">
          一括追加
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {parsedList.length === 0 ? (
          <Card noHover>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 mb-2 text-primary">
                <Icon name="auto_awesome" size={24} />
                <h2 className="text-lg font-bold">なぐり書きリストから一括登録</h2>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                複数行のテキストを貼り付けると、AIが名前、国籍、親密度（☆の数）、年齢、メモなどを一度にパースしてリスト化します。
              </p>
              
              <Textarea 
                label="人物リスト" 
                placeholder={`【入力フォーマットの例】\n🇯🇵☀️momo:（27）/ 渋谷でバーテンダーしてる / ☆☆\n🇹🇼Lonny / カップルでスノボインストラクターをしてる / 男性 / ☆\n🇸🇦Osama / 最初の方に仲良くなった / 男性 / ☆☆`}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                rows={8}
                className="font-mono text-sm leading-relaxed"
              />

              <Input 
                label="一括適用するタグ (カンマ区切り)" 
                placeholder="例: フィリピン留学, 友達" 
                value={defaultTagsInput}
                onChange={(e) => setDefaultTagsInput(e.target.value)}
              />

              <Button 
                type="button" 
                onClick={handleAnalyze} 
                disabled={isAnalyzing || !bulkText.trim()}
                className="mt-2 w-full py-4 text-base flex justify-center items-center"
              >
                {isAnalyzing ? (
                  <><Icon name="sync" className="animate-spin mr-2" />AI解析中...</>
                ) : (
                  <><Icon name="auto_awesome" className="mr-2" />AIで一括パースする</>
                )}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">解析結果の確認・編集 ({parsedList.length}人)</h2>
              <Button 
                variant="icon" 
                className="text-red-500 hover:bg-red-500/10 rounded-full"
                onClick={() => setParsedList([])}
                title="やり直す"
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
                    className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors p-1"
                    title="この人物を削除"
                  >
                    <Icon name="delete" size={20} />
                  </button>

                  <div className="text-xs font-bold text-gray-400 mb-3">#{index + 1} 人目</div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input 
                      label="名前" 
                      placeholder="名前" 
                      value={person.name} 
                      onChange={(e) => handleUpdateField(index, 'name', e.target.value)} 
                    />

                    <CountrySelect 
                      value={person.country_code} 
                      onChange={(val) => handleUpdateField(index, 'country_code', val)} 
                    />

                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-bold ml-1">性別</label>
                      <select 
                        className="input-field"
                        value={person.gender}
                        onChange={(e) => handleUpdateField(index, 'gender', e.target.value as GenderType | '')}
                      >
                        <option value="">未設定</option>
                        <option value="male">男性</option>
                        <option value="female">女性</option>
                        <option value="other">その他</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-bold ml-1">親密度</label>
                      <select 
                        className="input-field"
                        value={person.closeness}
                        onChange={(e) => handleUpdateField(index, 'closeness', e.target.value as ClosenessLevel)}
                      >
                        <option value="none">無 (★なし)</option>
                        <option value="level_1">★ (繋がりがある)</option>
                        <option value="level_2">★★ (会う機会があれば)</option>
                        <option value="level_3">★★★ (会いたい！)</option>
                        <option value="special">特別 (特別な存在)</option>
                      </select>
                    </div>

                    <Input 
                      label="生まれ年 (西暦)" 
                      placeholder="例: 2002 (自動計算済)" 
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      value={person.birth_year || ''} 
                      onChange={(e) => handleUpdateField(index, 'birth_year', e.target.value ? Number(e.target.value) : null)} 
                    />

                    <Input 
                      label="タグ (カンマ区切り)" 
                      placeholder="例: 留学, 友達" 
                      value={person.tags.join(', ')} 
                      onChange={(e) => handleUpdateField(index, 'tags', e.target.value.split(',').map(t => t.trim()).filter(Boolean))} 
                    />

                    <div className="md:col-span-2">
                      <Textarea 
                        label="メモ" 
                        placeholder="メモ" 
                        value={person.memo} 
                        onChange={(e) => handleUpdateField(index, 'memo', e.target.value)} 
                        rows={2}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            <div className="flex gap-4 mt-6">
              <Button 
                type="button" 
                className="flex-1 py-4 text-lg bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600" 
                onClick={() => setParsedList([])}
                disabled={isSubmitting}
              >
                キャンセル
              </Button>
              <Button 
                type="button" 
                className="flex-1 py-4 text-lg" 
                onClick={handleSaveAll}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <><Icon name="sync" className="animate-spin mr-2" />保存中...</>
                ) : (
                  <><Icon name="save" className="mr-2" />一括保存して終了</>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
