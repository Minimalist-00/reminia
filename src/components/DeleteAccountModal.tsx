"use client";

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Icon } from '@/components/Icon';
import { Input } from '@/components/Input';
import { toast } from 'sonner';
import { supabase } from '@/utils/supabase/client';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function DeleteAccountModal({ isOpen, onClose, onSuccess }: DeleteAccountModalProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState(1);
  const [confirmText, setConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setConfirmText('');
      setIsDeleting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const targetPhrase = t('退会します');

  const handleDelete = async () => {
    if (confirmText !== targetPhrase) {
      toast.error(t('エラー'), { description: t('確認用のテキストが一致しません。') });
      return;
    }

    setIsDeleting(true);
    try {
      const { error } = await supabase.rpc('delete_current_user');
      if (error) {
        toast.error(t('エラー'), { description: error.message });
      } else {
        toast.success(t('成功'), { description: t('退会手続きを完了しました') });
        onSuccess();
      }
    } catch (err) {
      toast.error(t('エラー'), { description: t('通信エラーが発生しました。') });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-neutral-900 rounded-3xl p-6 max-w-md w-full border border-gray-100 dark:border-white/10 shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Warning Icon with Pulsing Effect */}
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center text-red-500 animate-pulse">
            <Icon name="warning" size={36} />
          </div>
        </div>

        {/* Step Indicator dots */}
        <div className="flex justify-center gap-1.5 mb-6">
          <span className={`h-1.5 rounded-full transition-all duration-300 ${step >= 1 ? 'w-8 bg-red-500' : 'w-2 bg-gray-200 dark:bg-neutral-700'}`} />
          <span className={`h-1.5 rounded-full transition-all duration-300 ${step >= 2 ? 'w-8 bg-red-500' : 'w-2 bg-gray-200 dark:bg-neutral-700'}`} />
          <span className={`h-1.5 rounded-full transition-all duration-300 ${step >= 3 ? 'w-8 bg-red-500' : 'w-2 bg-gray-200 dark:bg-neutral-700'}`} />
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h3 className="text-xl font-black text-gray-900 dark:text-white">
                {t('本当にアカウントを削除しますか？')}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t('退会手続きを開始します。アカウントに関連するすべてのデータが削除対象となります。')}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setStep(2)}
                className="w-full py-3.5 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 active:scale-95 transition-all shadow-lg shadow-red-500/20"
              >
                {t('削除する')}
              </button>
              <button
                onClick={onClose}
                className="w-full py-3.5 rounded-2xl bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-200 font-bold hover:opacity-80 active:scale-95 transition-all"
              >
                {t('考え直す')}
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-2 animate-in slide-in-from-right-5 duration-200">
              <h3 className="text-xl font-black text-red-500">
                {t('いいんですね？思い出はすべて消去され、復旧できません。')}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t('登録した大切な人々の情報、写真、そして共有したすべての思い出が永久に失われます。本当にいいのですね？')}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setStep(3)}
                className="w-full py-3.5 rounded-2xl bg-red-600 text-white font-bold hover:bg-red-700 active:scale-95 transition-all shadow-lg shadow-red-600/20"
              >
                {t('はい、次へ進みます')}
              </button>
              <button
                onClick={onClose}
                className="w-full py-3.5 rounded-2xl bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-200 font-bold hover:opacity-80 active:scale-95 transition-all"
              >
                {t('考え直す')}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in slide-in-from-right-5 duration-200">
            <div className="space-y-2">
              <h3 className="text-xl font-black text-red-600">
                {t('後悔しませんね？最終確認として「退会します」と入力してください。')}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t('この処理を実行すると、後戻りはできません。')}
              </p>
            </div>
            
            <div className="text-left">
              <Input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={targetPhrase}
                className="w-full py-3 px-4 border-2 border-red-200 focus:border-red-500 rounded-2xl text-center font-bold tracking-wider"
                disabled={isDeleting}
                autoFocus
              />
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleDelete}
                disabled={confirmText !== targetPhrase || isDeleting}
                className="w-full py-3.5 rounded-2xl bg-red-700 text-white font-bold hover:bg-red-800 active:scale-95 transition-all shadow-lg shadow-red-700/20 disabled:opacity-30 disabled:pointer-events-none disabled:transform-none"
              >
                {isDeleting ? t('退会手続き中...') : t('本当に削除する')}
              </button>
              <button
                onClick={onClose}
                disabled={isDeleting}
                className="w-full py-3.5 rounded-2xl bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-200 font-bold hover:opacity-80 active:scale-95 transition-all"
              >
                {t('考え直す')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
