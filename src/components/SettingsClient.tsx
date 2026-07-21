"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/utils/supabase/client';
import { Input } from '@/components/Input';
import { Icon } from '@/components/Icon';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { PageContainer } from '@/components/PageContainer';
import { FeedbackModal } from '@/components/FeedbackModal';
import { DeleteAccountModal } from '@/components/DeleteAccountModal';
import { TutorialModal } from '@/components/TutorialModal';

import { useSWRConfig } from 'swr';
import { compressAndUploadImage } from '@/utils/imageUpload';
import { usePeople } from '@/hooks/usePeople';
import { useAllMemories } from '@/hooks/useAllMemories';
import { ImageCropperModal } from '@/components/ImageCropperModal';
import { BetaBadge } from '@/components/BetaBadge';
import { DatePicker } from '@/components/DatePicker';

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableItemProps {
  id: string;
  count: number;
  editingId: string | null;
  editValue: string;
  isRenaming: boolean;
  setEditValue: (val: string) => void;
  handleRename: (id: string) => void;
  setEditingId: (id: string | null) => void;
  handleDelete: (id: string) => void;
  t: (key: string) => string;
  prefix?: string;
}

function SortableItem({
  id,
  count,
  editingId,
  editValue,
  isRenaming,
  setEditValue,
  handleRename,
  setEditingId,
  handleDelete,
  t,
  prefix = ''
}: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    backgroundColor: isDragging ? 'var(--background-secondary)' : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between py-2.5 border-b border-gray-100 dark:border-white/5 last:border-b-0 ${isDragging ? 'opacity-50' : ''}`}
    >
      {editingId === id ? (
        <div className="flex items-center gap-2 flex-1 mr-4">
          <Input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="py-1 px-3 text-sm h-9"
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Enter') handleRename(id);
              if (e.key === 'Escape') setEditingId(null);
            }}
            autoFocus
          />
          <button
            onClick={() => handleRename(id)}
            disabled={isRenaming}
            className="btn-icon text-primary p-1"
            title={t('保存')}
          >
            <Icon name="check" size={20} />
          </button>
          <button
            onClick={() => setEditingId(null)}
            className="btn-icon text-gray-400 p-1"
            title={t('キャンセル')}
          >
            <Icon name="close" size={20} />
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{prefix}{id}</span>
            <span className="text-xs text-gray-400">({count})</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                setEditingId(id);
                setEditValue(id);
              }}
              className="btn-icon text-gray-500 hover:text-foreground p-1"
              title={t('名前変更')}
            >
              <Icon name="edit" size={18} />
            </button>
            <button
              onClick={() => handleDelete(id)}
              className="btn-icon text-red-500 hover:text-red-600 p-1"
              title={t('削除')}
            >
              <Icon name="delete" size={18} />
            </button>
            {/* Drag Handle */}
            <button
              className="btn-icon text-gray-400 cursor-grab active:cursor-grabbing p-1 touch-none ml-1"
              title={t('並び替え')}
              {...attributes}
              {...listeners}
            >
              <Icon name="menu" size={20} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

import { Database } from '@/types/database.types';
import { User } from '@supabase/supabase-js';

type Profile = Database['public']['Tables']['profiles']['Row'];
type Person = Database['public']['Tables']['people']['Row'];
type Memory = Database['public']['Tables']['memories']['Row'];

export function SettingsClient({ 
  initialUser = null, 
  initialProfile = null, 
  initialPeople = [], 
  initialMemories = [] 
}: { 
  initialUser?: User | null, 
  initialProfile?: Profile | null, 
  initialPeople?: Person[], 
  initialMemories?: Memory[] 
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [birthDate, setBirthDate] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const { language, setLanguage, t } = useLanguage();
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [isExportingPeople, setIsExportingPeople] = useState(false);
  const [isExportingMemories, setIsExportingMemories] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isTutorialModalOpen, setIsTutorialModalOpen] = useState(false);

  const [identities, setIdentities] = useState<any[]>([]);
  const [isLinking, setIsLinking] = useState<string | null>(null);
  const [isUnlinking, setIsUnlinking] = useState<string | null>(null);

  const { people, isLoading: isPeopleLoading } = usePeople(initialPeople);
  const { memories, isLoading: isMemoriesLoading } = useAllMemories(initialMemories);
  const { mutate: globalMutate } = useSWRConfig();

  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [isTagsExpanded, setIsTagsExpanded] = useState(false);
  const [tagOrder, setTagOrder] = useState<string[]>([]);

  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editCategoryValue, setEditCategoryValue] = useState('');
  const [isRenamingCategory, setIsRenamingCategory] = useState(false);
  const [isCategoriesExpanded, setIsCategoriesExpanded] = useState(false);
  const [categoryOrder, setCategoryOrder] = useState<string[]>([]);

  const dndIdTags = React.useId();
  const dndIdCategories = React.useId();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // タグの使用回数の集計とユニークなタグ一覧の作成
  const tagCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    people.forEach((p) => {
      if (p.tags) {
        p.tags.forEach((tag) => {
          counts[tag] = (counts[tag] || 0) + 1;
        });
      }
    });
    return counts;
  }, [people]);

  const uniqueTags = React.useMemo(() => {
    return Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a]);
  }, [tagCounts]);

  const orderedTags = React.useMemo(() => {
    const sorted = [...uniqueTags];
    sorted.sort((a, b) => {
      const idxA = tagOrder.indexOf(a);
      const idxB = tagOrder.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return tagCounts[b] - tagCounts[a];
    });
    return sorted;
  }, [uniqueTags, tagOrder, tagCounts]);

  // カテゴリの使用回数の集計とユニークなカテゴリ一覧の作成
  const categoryCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    memories.forEach((m) => {
      if (m.categories) {
        m.categories.forEach((cat) => {
          counts[cat] = (counts[cat] || 0) + 1;
        });
      }
    });
    return counts;
  }, [memories]);

  const uniqueCategories = React.useMemo(() => {
    return Object.keys(categoryCounts).sort((a, b) => categoryCounts[b] - categoryCounts[a]);
  }, [categoryCounts]);

  const orderedCategories = React.useMemo(() => {
    const sorted = [...uniqueCategories];
    sorted.sort((a, b) => {
      const idxA = categoryOrder.indexOf(a);
      const idxB = categoryOrder.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return categoryCounts[b] - categoryCounts[a];
    });
    return sorted;
  }, [uniqueCategories, categoryOrder, categoryCounts]);

  const handleCategoryDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = orderedCategories.indexOf(active.id as string);
      const newIndex = orderedCategories.indexOf(over.id as string);
      const newOrder = arrayMove(orderedCategories, oldIndex, newIndex);
      setCategoryOrder(newOrder);
      // Immediately save to profile
      saveProfileField('category_order', newOrder, { title: t('並び替えを保存しました'), description: '' });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = orderedTags.indexOf(active.id as string);
      const newIndex = orderedTags.indexOf(over.id as string);
      const newOrder = arrayMove(orderedTags, oldIndex, newIndex);
      setTagOrder(newOrder);
      // Immediately save to profile
      saveProfileField('tag_order', newOrder, { title: t('並び替えを保存しました'), description: '' });
    }
  };

  const handleRenameTag = async (oldTag: string) => {
    const newTag = editValue.trim();
    if (!newTag) {
      toast.error(t('エラー'), { description: t('タグ名は空にできません') });
      return;
    }
    if (newTag === oldTag) {
      setEditingTag(null);
      return;
    }
    
    setIsRenaming(true);
    const { error } = await supabase.rpc('rename_tag', { old_tag: oldTag, new_tag: newTag });
    if (error) {
      toast.error(t('エラー'), { description: error.message });
    } else {
      toast.success(t('成功'), { description: t('タグ名を変更しました') });
      setEditingTag(null);
      await globalMutate(
        (key: any) => typeof key === 'string' && (key === 'people' || key.startsWith('person-'))
      );
    }
    setIsRenaming(false);
  };

  const handleDeleteTag = async (tagToDelete: string) => {
    toast(t('本当に削除しますか？'), {
      description: t('このタグを使用しているすべての人物からタグが削除されます。この操作は取り消せません。'),
      action: {
        label: t('削除する'),
        onClick: async () => {
          const { error } = await supabase.rpc('delete_tag', { tag_to_delete: tagToDelete });
          if (error) {
            toast.error(t('エラー'), { description: error.message });
          } else {
            toast.success(t('成功'), { description: t('タグを削除しました') });
            await globalMutate(
              (key: any) => typeof key === 'string' && (key === 'people' || key.startsWith('person-'))
            );
          }
        }
      },
      cancel: {
        label: t('キャンセル'),
        onClick: () => {}
      }
    });
  };

  const handleRenameCategory = async (oldCategory: string) => {
    const newCategory = editCategoryValue.trim();
    if (!newCategory) {
      toast.error(t('エラー'), { description: t('カテゴリ名は空にできません') });
      return;
    }
    if (newCategory === oldCategory) {
      setEditingCategory(null);
      return;
    }
    
    setIsRenamingCategory(true);
    const { error } = await supabase.rpc('rename_category', { old_category: oldCategory, new_category: newCategory });
    if (error) {
      toast.error(t('エラー'), { description: error.message });
    } else {
      toast.success(t('成功'), { description: t('カテゴリ名を変更しました') });
      setEditingCategory(null);
      await globalMutate('all-memories');
    }
    setIsRenamingCategory(false);
  };

  const handleDeleteCategory = async (categoryToDelete: string) => {
    toast(t('本当に削除しますか？'), {
      description: t('このカテゴリを使用しているすべての思い出からカテゴリが削除されます。この操作は取り消せません。'),
      action: {
        label: t('削除する'),
        onClick: async () => {
          const { error } = await supabase.rpc('delete_category', { category_to_delete: categoryToDelete });
          if (error) {
            toast.error(t('エラー'), { description: error.message });
          } else {
            toast.success(t('成功'), { description: t('カテゴリを削除しました') });
            await globalMutate('all-memories');
          }
        }
      },
      cancel: {
        label: t('キャンセル'),
        onClick: () => {}
      }
    });
  };

  useEffect(() => {
    const initializeProfile = async () => {
      let user = initialUser;
      let data = initialProfile;

      if (!user) {
        const { data: userData } = await supabase.auth.getUser();
        user = userData.user;
      }
      
      if (!user) {
        setLoading(false);
        return;
      }
      
      setUserId(user.id);
      setUserEmail(user.email || null);
      if (user.identities) {
        setIdentities(user.identities);
      }

      // sessionStorageから連携中のプロバイダを確認し、連携が成功しているか判定する
      const linkingProvider = sessionStorage.getItem('linking_provider');
      if (linkingProvider) {
        const isLinked = user.identities?.some((id: any) => id.provider === linkingProvider);
        if (isLinked) {
          if (linkingProvider === 'google') {
            toast.success(t('Googleアカウントを連携しました'));
          }
        }
        sessionStorage.removeItem('linking_provider');
      }
      
      if (!data && user.id) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        data = profileData;
      }
        
      if (data) {
        setName(data.name || '');
        setAvatarUrl(data.avatar_url || null);
        setBirthDate(data.birth_date || '');
        if (data.language) setLanguage(data.language as 'ja' | 'en');
        if (data.tag_order) setTagOrder(data.tag_order);
        if (data.category_order) setCategoryOrder(data.category_order);
      }
      
      const currentTheme = (data && data.theme) 
        ? data.theme 
        : (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

      setTheme(currentTheme);

      if (currentTheme === 'dark') {
        document.documentElement.classList.add('dark');
        localStorage.setItem('reminia_theme', 'dark');
        document.cookie = 'reminia_theme=dark; path=/; max-age=31536000';
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('reminia_theme', 'light');
        document.cookie = 'reminia_theme=light; path=/; max-age=31536000';
      }
      
      setLoading(false);
    };
    
    initializeProfile();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, initialUser, initialProfile]);

  const saveProfileField = async (field: string, value: any, customSuccessMsg?: { title: string, description: string }) => {
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ [field]: value || null } as any)
      .eq('id', userId);
      
    if (error) {
      toast.error(t('エラー'), { description: error.message });
    } else {
      if (customSuccessMsg) {
        toast.success(customSuccessMsg.title, { description: customSuccessMsg.description });
      } else {
        toast.success(t('保存しました'), { description: t('設定を更新しました') });
      }
      globalMutate('current-profile');
    }
    setSaving(false);
  };

  const handlePasswordReset = async () => {
    if (!userEmail) return;
    setIsSendingReset(true);
    const { error } = await supabase.auth.resetPasswordForEmail(userEmail, {
      redirectTo: `${window.location.origin}/update-password`,
    });
    
    if (error) {
      toast.error(t('エラー'), { description: error.message });
    } else {
      toast.success(t('成功'), { description: t('パスワード変更メールを送信しました。メールのリンクから新しいパスワードを設定してください。') });
    }
    setIsSendingReset(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    // キャッシュをすべてクリアする
    await globalMutate(() => true, undefined, { revalidate: false });
    
    toast.success(t('成功'), { description: t('ログアウトしました') });
    router.push('/login');
    router.refresh();
  };

  const handleLinkIdentity = async (provider: 'google' | 'apple') => {
    console.log('handleLinkIdentity triggered for:', provider);
    toast.info(`Linking ${provider}...`);
    setIsLinking(provider);
    try {
      // 連携処理の開始を記録
      sessionStorage.setItem('linking_provider', provider);
      
      const { error } = await supabase.auth.linkIdentity({
        provider,
        options: {
          redirectTo: `${window.location.origin}/settings`,
        },
      });
      console.log('linkIdentity result error:', error);
      if (error) {
        toast.error(t('エラー'), { description: error.message });
        sessionStorage.removeItem('linking_provider');
      }
    } catch (error: any) {
      console.error('linkIdentity caught error:', error);
      toast.error(t('エラー'), { description: error.message });
      sessionStorage.removeItem('linking_provider');
    } finally {
      setIsLinking(null);
    }
  };

  const handleUnlinkIdentity = async (identity: any) => {
    if (identities.length <= 1) {
      toast.error(t('エラー'), { description: t('最後の認証方法は解除できません') });
      return;
    }
    
    toast(t('連携を解除しますか？'), {
      description: t('このアカウントでのログインができなくなります。'),
      action: {
        label: t('解除する'),
        onClick: async () => {
          setIsUnlinking(identity.provider);
          try {
            const { error } = await supabase.auth.unlinkIdentity(identity);
            if (error) {
              toast.error(t('エラー'), { description: error.message });
            } else {
              toast.success(t('成功'), { description: t('アカウント連携を解除しました') });
              setIdentities(identities.filter(id => id.identity_id !== identity.identity_id));
            }
          } catch (error: any) {
             toast.error(t('エラー'), { description: error.message });
          } finally {
            setIsUnlinking(null);
          }
        }
      },
      cancel: { label: t('キャンセル'), onClick: () => {} }
    });
  };

  const handleDeleteSuccess = async () => {
    await supabase.auth.signOut();
    // キャッシュをすべてクリアする
    await globalMutate(() => true, undefined, { revalidate: false });
    router.push('/login');
    router.refresh();
  };

  const downloadFallback = (text: string, filename: string) => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(t('成功'), { description: t('エクスポートしました') });
  };

  const exportToMarkdown = async (text: string, filename: string) => {
    if (navigator.share) {
      const file = new File([text], filename, { type: 'text/markdown;charset=utf-8' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: filename,
            text: t('データのエクスポート'),
          });
          toast.success(t('成功'), { description: t('エクスポートしました') });
          return;
        } catch (err: any) {
          if (err.name !== 'AbortError') {
            downloadFallback(text, filename);
          }
          return;
        }
      }
    }
    downloadFallback(text, filename);
  };

  const handleExportPeople = async () => {
    if (!userId) return;
    setIsExportingPeople(true);
    try {
      const { data, error } = await supabase
        .from('people')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      if (!data || data.length === 0) {
        toast.error(t('エラー'), { description: t('データが見つかりません') });
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      let markdown = `# People Export (${today})\n\n`;

      data.forEach((person) => {
        markdown += `## ${person.name || t('未設定')}\n`;
        if (person.country_code) markdown += `- ${t('国')}: ${person.country_code}\n`;
        if (person.met_at) markdown += `- ${t('いつ出会ったか')}: ${person.met_at}\n`;
        if (person.tags && person.tags.length > 0) markdown += `- ${t('タグ')}: ${person.tags.join(', ')}\n`;
        if (person.gender) markdown += `- ${t('性別')}: ${person.gender === 'male' ? t('男性') : person.gender === 'female' ? t('女性') : t('その他')}\n`;
        if (person.birth_year) markdown += `- ${t('生まれ年 (西暦)')}: ${person.birth_year}\n`;
        if (person.closeness) markdown += `- ${t('親密度')}: ${person.closeness.replace('level_', 'Level ')}\n`;
        if (person.memo) markdown += `- ${t('メモ')}:\n  ${person.memo.split('\n').join('\n  ')}\n`;
        markdown += `\n---\n\n`;
      });

      await exportToMarkdown(markdown, `people_export_${today}.md`);
    } catch (error: any) {
      toast.error(t('エラー'), { description: t('エクスポートに失敗しました') });
    } finally {
      setIsExportingPeople(false);
    }
  };

  const handleExportMemories = async () => {
    if (!userId) return;
    setIsExportingMemories(true);
    try {
      const { data, error } = await supabase
        .from('memories')
        .select('*, person:people(name)')
        .order('happened_at', { ascending: false })
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      if (!data || data.length === 0) {
        toast.error(t('エラー'), { description: t('データが見つかりません') });
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      let markdown = `# Memories Export (${today})\n\n`;

      data.forEach((memory) => {
        const title = memory.title || t('無題の思い出');
        const date = memory.happened_at ? ` (${memory.happened_at})` : '';
        markdown += `## ${title}${date}\n`;
        
        let personName = t('未設定');
        if (memory.person) {
          if (Array.isArray(memory.person)) {
            personName = memory.person[0]?.name || t('未設定');
          } else {
            personName = (memory.person as any).name || t('未設定');
          }
        }
        markdown += `- ${t('誰との思い出？')}: ${personName}\n`;
        
        if (memory.location) markdown += `- ${t('どこで')}: ${memory.location}\n`;
        if (memory.description) markdown += `- ${t('内容')}:\n  ${memory.description.split('\n').join('\n  ')}\n`;
        markdown += `\n---\n\n`;
      });

      await exportToMarkdown(markdown, `memories_export_${today}.md`);
    } catch (error: any) {
      toast.error(t('エラー'), { description: t('エクスポートに失敗しました') });
    } finally {
      setIsExportingMemories(false);
    }
  };

  const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newTheme = e.target.value as 'light' | 'dark';
    setTheme(newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
      localStorage.setItem('reminia_theme', 'dark');
      document.cookie = 'reminia_theme=dark; path=/; max-age=31536000';
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('reminia_theme', 'light');
      document.cookie = 'reminia_theme=light; path=/; max-age=31536000';
    }
    saveProfileField('theme', newTheme);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        setImageSrc(reader.result as string);
        setIsCropperOpen(true);
      };
      reader.readAsDataURL(file);
      e.target.value = ''; // Reset input
    }
  };

  const handleCropComplete = async (croppedFile: File) => {
    setIsUploading(true);
    try {
      const url = await compressAndUploadImage(croppedFile, { imageType: 'avatar', bucketName: 'avatars' });
      if (url) {
        setAvatarUrl(url);
        // 画像アップロード後、自動でプロフィールに保存する
        if (userId) {
          const { error } = await supabase.from('profiles').upsert({
            id: userId,
            name: name || null,
            avatar_url: url,
            birth_date: birthDate || null,
            theme,
            language,
          });
          if (!error) {
            toast.success(t('保存しました'), { description: t('プロフィール画像を更新しました') });
            globalMutate('current-profile');
          }
        }
      } else {
        toast.error(t('エラー'), { description: t('画像のアップロードに失敗しました') });
      }
    } catch (e) {
      toast.error(t('エラー'), { description: t('画像のアップロードに失敗しました') });
    } finally {
      setIsUploading(false);
    }
  };

  const headerProps = {
    onTitleClick: () => router.push('/'),
    headerLeftElement: (
      <Link 
        href="/" 
        className="flex items-center gap-2.5 -ml-2 hover:opacity-80 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        <img src="/icon.png" alt="Reminia Logo" className="w-8 h-8 rounded-lg shadow-sm" />
        <span className="text-xl font-bold tracking-tight">Reminia</span>
      </Link>
    ),
    headerRightElement: (
      <div className="flex items-center gap-1">
        {/* PC版のみ表示するナビゲーション */}
        <div className="hidden md:flex items-center gap-1">
          <Link href="/" className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity w-10 h-10" aria-label={t('人一覧')}>
            <Icon name="groups" size={24} />
          </Link>
          <Link href="/memories" className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity w-10 h-10" aria-label={t('アルバム')}>
            <Icon name="photo_album" size={24} />
          </Link>
        </div>

        <button 
          className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity"
          onClick={() => setIsTutorialModalOpen(true)}
          aria-label={t('ヘルプ')}
        >
          <Icon name="lightbulb" size={24} />
        </button>
        <button 
          className="btn-icon text-foreground opacity-60 hover:opacity-100 transition-opacity w-10 h-10"
          onClick={() => setIsFeedbackModalOpen(true)}
          aria-label={t('フィードバックを送信')}
        >
          <Icon name="mail" size={24} />
        </button>

        {/* PC版のみ表示する設定アイコン */}
        <div className="hidden md:flex items-center">
          <div className="btn-icon btn-icon-active -mr-2 w-10 h-10 cursor-default pointer-events-none" aria-label={t('設定')}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="You" className="w-6 h-6 rounded-full object-cover" />
            ) : (
              <Icon name="settings" size={24} />
            )}
          </div>
        </div>
      </div>
    ),
  };

  if (loading || isPeopleLoading) {
    return (
      <PageContainer isWide={true} {...headerProps}>

        <div className="flex-1 flex items-center justify-center h-[calc(100vh-180px)]">
          <div className="opacity-40 text-base">{t('読み込み中...')}</div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer isWide={true} {...headerProps}>


      <div className="settings-content">

        {/* プロフィールカード */}
        <div className="settings-card">
          <h2 className="settings-card-title">{t('プロフィール')}</h2>
          <div className="settings-card-divider" />
          
          {/* アイコン画像 */}
          <div className="flex flex-col items-center mb-3">
            <div className="relative">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 flex items-center justify-center border-4 border-white dark:border-gray-800 shadow-sm relative">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <Icon name="person" size={48} className="text-gray-400" />
                )}
                {isUploading && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
              </div>
              <label className="absolute bottom-0 right-0 w-8 h-8 flex items-center justify-center bg-primary text-primary-foreground rounded-full cursor-pointer shadow-sm hover:opacity-80 transition-opacity disabled:opacity-50 border-2 border-white dark:border-gray-800">
                <Icon name="photo_camera" size={16} />
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/jpeg, image/png, image/webp, image/gif, image/heic"
                  onChange={handleImageChange} 
                  disabled={isUploading}
                />
              </label>
            </div>
          </div>

          <div className="settings-field-group">
            <label className="settings-field-label">{t('名前')}</label>
            <div className="settings-input">
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => saveProfileField('name', name)}
                placeholder={t('名前')}
              />
            </div>
          </div>

          <div className="settings-field-group">
            <label className="settings-field-label">{t('生年月日')}</label>
            <div className="settings-input">
              <div className="relative">
                <Input
                  type="text"
                  value={birthDate}
                  onChange={(e) => {
                    setBirthDate(e.target.value);
                    saveProfileField('birth_date', e.target.value);
                  }}
                  onBlur={() => saveProfileField('birth_date', birthDate)}
                  onClear={() => {
                    setBirthDate('');
                    saveProfileField('birth_date', null);
                  }}
                  rightElement={
                    <DatePicker 
                      value={birthDate} 
                      onChange={(val) => {
                        setBirthDate(val);
                        saveProfileField('birth_date', val);
                      }} 
                    />
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* アプリ設定カード */}
        <div className="settings-card">
          <h2 className="settings-card-title">{t('アプリ設定')}</h2>
          <div className="settings-card-divider" />

          <div className="settings-field-group">
            <label className="settings-field-label">{t('テーマ')}</label>
            <select
              className="settings-select"
              value={theme}
              onChange={handleThemeChange}
            >
              <option value="light">{t('ライトモード')}</option>
              <option value="dark">{t('ダークモード')}</option>
            </select>
          </div>

          <div className="settings-field-group">
            <label className="settings-field-label">{t('言語')}</label>
            <select
              className="settings-select"
              value={language}
              onChange={(e) => {
                const newLang = e.target.value as 'ja' | 'en';
                setLanguage(newLang);
                if (newLang === 'en') {
                  saveProfileField('language', newLang, { title: 'Saved', description: 'Settings updated' });
                } else {
                  saveProfileField('language', newLang, { title: '保存しました', description: '設定を更新しました' });
                }
              }}
            >
              <option value="ja">{t('日本語')}</option>
              <option value="en">{t('English')}</option>
            </select>
          </div>
        </div>

        {/* タグ管理カード */}
        <div className="settings-card">
          <div 
            className="flex justify-between items-center cursor-pointer select-none"
            onClick={() => setIsTagsExpanded(!isTagsExpanded)}
          >
            <h2 className="settings-card-title !mb-0">{t('タグを管理')}</h2>
            <Icon name={isTagsExpanded ? "expand_less" : "expand_more"} size={24} className="text-gray-500 transition-transform" />
          </div>
          
          {isTagsExpanded && (
            <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="settings-card-divider" />
              
              {orderedTags.length === 0 ? (
                <p className="text-sm text-gray-500 py-2">{t('登録されているタグはありません。')}</p>
              ) : (
                <DndContext
                  id={dndIdTags}
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={orderedTags}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="flex flex-col gap-2">
                      {orderedTags.map((tag) => (
                        <SortableItem
                          key={tag}
                          id={tag}
                          count={tagCounts[tag]}
                          editingId={editingTag}
                          editValue={editValue}
                          isRenaming={isRenaming}
                          setEditValue={setEditValue}
                          handleRename={handleRenameTag}
                          setEditingId={setEditingTag}
                          handleDelete={handleDeleteTag}
                          t={t}
                          prefix="#"
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>
          )}
        </div>

        {/* カテゴリ管理カード */}
        <div className="settings-card">
          <div 
            className="flex justify-between items-center cursor-pointer select-none"
            onClick={() => setIsCategoriesExpanded(!isCategoriesExpanded)}
          >
            <h2 className="settings-card-title !mb-0">{t('カテゴリを管理')}</h2>
            <Icon name={isCategoriesExpanded ? "expand_less" : "expand_more"} size={24} className="text-gray-500 transition-transform" />
          </div>
          
          {isCategoriesExpanded && (
            <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="settings-card-divider" />
              
              {orderedCategories.length === 0 ? (
                <p className="text-sm text-gray-500 py-2">{t('登録されているカテゴリはありません。')}</p>
              ) : (
                <DndContext
                  id={dndIdCategories}
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleCategoryDragEnd}
                >
                  <SortableContext
                    items={orderedCategories}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="flex flex-col gap-2">
                      {orderedCategories.map((category) => (
                        <SortableItem
                          key={category}
                          id={category}
                          count={categoryCounts[category]}
                          editingId={editingCategory}
                          editValue={editCategoryValue}
                          isRenaming={isRenamingCategory}
                          setEditValue={setEditCategoryValue}
                          handleRename={handleRenameCategory}
                          setEditingId={setEditingCategory}
                          handleDelete={handleDeleteCategory}
                          t={t}
                          prefix=""
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>
          )}
        </div>

        {/* アカウント設定カード */}
        <div className="settings-card">
          <h2 className="settings-card-title">{t('アカウント設定')}</h2>
          <div className="settings-card-divider" />
          
          <div className="settings-field-group">
            <label className="settings-field-label">{t('パスワードの変更')}</label>
            <p className="text-sm text-gray-500 mb-2">{t('パスワードを変更するためのリンクをご登録のメールアドレスに送信します。')}</p>
            <button
              className="w-full justify-center py-3 rounded-2xl font-bold transition-all bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50 disabled:transform-none"
              onClick={handlePasswordReset}
              disabled={isSendingReset}
            >
              {isSendingReset ? t('送信中...') : t('パスワードを変更する')}
            </button>
          </div>

          <div className="settings-field-group mt-6">
            <label className="settings-field-label">{t('アカウント連携')}</label>
            <p className="text-sm text-gray-500 mb-3">{t('他のアカウントを連携することで、複数の方法でログインできるようになります。')}</p>
            
            <div className="flex flex-col gap-3">
              {/* Google */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                    <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
                      <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
                        <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z"/>
                        <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z"/>
                        <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z"/>
                        <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z"/>
                      </g>
                    </svg>
                  </div>
                  <span className="font-semibold text-sm">Google</span>
                </div>
                {identities.find(id => id.provider === 'google') ? (
                  <button 
                    onClick={() => handleUnlinkIdentity(identities.find(id => id.provider === 'google'))}
                    disabled={isUnlinking === 'google'}
                    className="text-xs font-bold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-neutral-800/80 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400 transition-all px-4 py-2 rounded-full border border-gray-200 dark:border-white/5 cursor-pointer disabled:opacity-50"
                  >
                    {isUnlinking === 'google' ? t('処理中...') : t('連携解除')}
                  </button>
                ) : (
                  <button 
                    onClick={() => handleLinkIdentity('google')}
                    disabled={isLinking === 'google'}
                    className="text-xs font-bold text-[var(--foreground)] bg-[var(--primary)] hover:opacity-90 active:scale-95 transition-all px-4 py-2 rounded-full shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {isLinking === 'google' ? t('処理中...') : t('連携する')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* データのエクスポートカード */}
        <div className="settings-card">
          <h2 className="settings-card-title flex items-center">
            {t('データのエクスポート')}
            <BetaBadge />
          </h2>
          <div className="settings-card-divider" />
          
          <div className="settings-field-group">
            <p className="text-sm text-gray-500 mb-2">{t('バックアップや他のアプリでの閲覧用に、データをMarkdown形式で出力できます。')}</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                className="flex-1 justify-center py-3 rounded-2xl font-bold transition-all bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50 disabled:transform-none"
                onClick={handleExportPeople}
                disabled={isExportingPeople}
              >
                {isExportingPeople ? t('エクスポート中...') : t('人の情報をエクスポート')}
              </button>
              <button
                className="flex-1 justify-center py-3 rounded-2xl font-bold transition-all bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10 hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50 disabled:transform-none"
                onClick={handleExportMemories}
                disabled={isExportingMemories}
              >
                {isExportingMemories ? t('エクスポート中...') : t('思い出をエクスポート')}
              </button>
            </div>
          </div>
        </div>
        {/* ボタン群 */}
        <div className="settings-actions mt-4 flex flex-col gap-2">
          <button
            className="settings-btn-logout"
            onClick={handleLogout}
          >
            {t('ログアウト')}
          </button>
          <button
            className="text-sm text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 font-semibold py-2 transition-colors hover:underline active:scale-95 mt-2"
            onClick={() => setIsDeleteModalOpen(true)}
          >
            {t('退会する')}
          </button>
        </div>

      </div>
      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
      />

      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onSuccess={handleDeleteSuccess}
      />

      <ImageCropperModal
        isOpen={isCropperOpen}
        imageSrc={imageSrc}
        onClose={() => setIsCropperOpen(false)}
        onCropCompleteAction={handleCropComplete}
      />
      <TutorialModal 
        isOpen={isTutorialModalOpen} 
        onClose={() => setIsTutorialModalOpen(false)} 
      />
    </PageContainer>
  );
}
