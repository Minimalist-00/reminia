"use client";

import React, { useState, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/utils/supabase/client';
import { toast } from 'sonner';

interface PasswordResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmail?: string;
}

export function PasswordResetModal({ isOpen, onClose, initialEmail = '' }: PasswordResetModalProps) {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEmail(initialEmail || '');
      setIsSending(false);
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpen, initialEmail]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSending) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSending, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error(t('エラー'), { description: t('メールアドレスを入力してください') });
      return;
    }

    setIsSending(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/update-password`,
      });

      if (error) {
        toast.error(t('エラー'), { description: error.message });
      } else {
        toast.success(t('成功'), { description: t('パスワード変更メールを送信しました。メールのリンクから新しいパスワードを設定してください。') });
        onClose();
      }
    } catch (err: any) {
      toast.error(t('エラー'), { description: err?.message || t('通信エラーが発生しました。') });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm animate-in fade-in"
      onClick={() => !isSending && onClose()}
    >
      <div
        className="bg-white dark:bg-[#121212] w-full max-w-md rounded-3xl shadow-xl flex flex-col border border-black/5 dark:border-white/10 animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 text-[var(--primary)] flex items-center justify-center">
              <Icon name="mail" size={18} />
            </div>
            <h2 className="text-lg font-bold">{t('パスワード再設定')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            className="btn-icon"
            title={t('閉じる')}
          >
            <Icon name="close" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate className="p-5 flex flex-col gap-6">
          <div className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {t('パスワードを変更するためのリンクをご登録のメールアドレスに送信します。')}
          </div>

          <Input
            label={t('メールアドレス')}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
            autoFocus
          />

          <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSending}
              className="px-5 py-3 rounded-2xl bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-200 font-bold hover:opacity-80 active:scale-95 transition-all disabled:opacity-50 text-sm"
            >
              {t('キャンセル')}
            </button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSending}
              className="px-6 py-3 justify-center flex items-center gap-2 text-sm"
            >
              {isSending && (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              )}
              {isSending ? t('送信中...') : t('送信する')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
