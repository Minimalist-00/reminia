import re

with open("src/app/person/add/page.tsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. import の追加
import_pattern = r"(import \{ useLanguage \} from '@/contexts/LanguageContext';)"
import_replacement = r"\1\nimport { SortableImageList } from '@/components/SortableImageList';"
content = re.sub(import_pattern, import_replacement, content)

# 2. MemoryData 型の追加
type_pattern = r"(type ClosenessLevel = Database\['public'\]\['Enums'\]\['closeness_level'\];)"
type_replacement = r"""\1

export type MemoryData = {
  id: string;
  title: string;
  happenedAt: string;
  location: string;
  description: string;
  imageUrls: string[];
};"""
content = re.sub(type_pattern, type_replacement, content)

# 3. state の入れ替え
state_pattern = r"// 思い出追加用 fields.*?const \[memoryDescription, setMemoryDescription\] = useState\(''\);"
state_replacement = r"// 思い出追加用 fields\n  const [memories, setMemories] = useState<MemoryData[]>([]);"
content = re.sub(state_pattern, state_replacement, content, flags=re.DOTALL)

# 4. handleSave 内の保存処理の入れ替え
save_pattern = r"// 思い出も追加する場合.*?mutate\('memories'\);\n\s*\}\n\s*\}"
save_replacement = r"""// 思い出も追加する場合
    if (memories.length > 0) {
      const validMemories = memories.filter(m => m.title.trim() || m.description.trim() || m.happenedAt || m.location.trim() || m.imageUrls.length > 0);
      
      if (validMemories.length > 0) {
        const memoryRecords = validMemories.map(m => ({
          person_id: newPerson.id,
          title: m.title.trim() || null,
          happened_at: m.happenedAt || null,
          location: m.location.trim() || null,
          description: m.description.trim() || null,
          image_urls: m.imageUrls.length > 0 ? m.imageUrls : null,
          shared_with_ids: [],
        }));
        
        const { error: memoryError } = await supabase
          .from('memories')
          .insert(memoryRecords);
        
        if (memoryError) {
          console.error('Error saving memory:', memoryError);
          toast.error(t('エラー'), { description: t('思い出の保存に一部失敗しました') });
        } else {
          mutate('memories');
        }
      }
    }"""
content = re.sub(save_pattern, save_replacement, content, flags=re.DOTALL)

# 5. state 初期化の書き換え
init_pattern = r"setMemoryTitle\(''\);\s*setMemoryDate\(''\);\s*setMemoryDescription\(''\);\s*setIsAddMemoryOpen\(false\);"
init_replacement = r"setMemories([]);"
content = re.sub(init_pattern, init_replacement, content)

# 6. UI部分の入れ替え
ui_pattern = r"<div className=\"border-t border-gray-200 dark:border-gray-800 pt-6 mt-2\">.*?</div>\s*</div>\s*</Card>"
ui_replacement = r"""<div className="border-t border-gray-200 dark:border-gray-800 pt-6 mt-2">
              <h3 className="text-md font-bold mb-4">{t('思い出')}</h3>
              
              <div className="flex flex-col gap-6">
                {memories.map((memory, index) => (
                  <MemoryInputBlock 
                    key={memory.id} 
                    memory={memory} 
                    onChange={(updated) => setMemories(prev => prev.map(m => m.id === updated.id ? updated : m))}
                    onRemove={() => setMemories(prev => prev.filter(m => m.id !== memory.id))}
                    index={index}
                  />
                ))}
              </div>
              
              <button 
                type="button" 
                onClick={() => {
                  setMemories([...memories, { id: crypto.randomUUID(), title: '', happenedAt: '', location: '', description: '', imageUrls: [] }]);
                }}
                className="flex items-center gap-2 text-primary font-bold hover:opacity-80 transition-opacity w-full text-left mt-4"
              >
                <Icon name="add_circle" size={24} />
                <span>{memories.length > 0 ? t('さらに思い出を追加する') : t('思い出も一緒に追加する')}</span>
              </button>
            </div>
          </div>
        </Card>"""
content = re.sub(ui_pattern, ui_replacement, content, flags=re.DOTALL)

# 7. ファイル末尾に MemoryInputBlock を追加
memory_input_block = r"""

function MemoryInputBlock({ 
  memory, 
  onChange, 
  onRemove,
  index 
}: { 
  memory: MemoryData;
  onChange: (m: MemoryData) => void;
  onRemove: () => void;
  index: number;
}) {
  const { t } = useLanguage();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    const availableSlots = 5 - memory.imageUrls.length;
    const filesToUpload = files.slice(0, availableSlots);
    
    if (files.length > availableSlots) {
      toast.warning(t('制限'), { description: t('画像は最大5枚までです。') + `${filesToUpload.length}` + t('枚のみアップロードします。') });
    }
    
    setIsUploading(true);
    
    const uploadPromises = filesToUpload.map(file => compressAndUploadImage(file));
    const results = await Promise.all(uploadPromises);
    
    const newUrls: string[] = [];
    let hasError = false;
    
    results.forEach(url => {
      if (url) {
        newUrls.push(url);
      } else {
        hasError = true;
      }
    });
    
    if (hasError) {
      toast.error(t('エラー'), { description: t('一部の画像のアップロードに失敗しました') });
    }
    
    if (newUrls.length > 0) {
      onChange({ ...memory, imageUrls: [...memory.imageUrls, ...newUrls] });
    }
    
    setIsUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-4 pl-3 border-l-2 border-primary/30 relative group pb-4 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <button 
        type="button" 
        onClick={onRemove}
        className="absolute -right-2 -top-2 w-8 h-8 flex items-center justify-center rounded-full bg-red-100 text-red-500 hover:bg-red-200 transition-colors md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
        title={t('削除')}
      >
        <Icon name="close" size={16} />
      </button>

      <Input 
        label={t('タイトル')} 
        placeholder={t('例: はじめてのご飯')} 
        value={memory.title}
        onChange={(e) => onChange({ ...memory, title: e.target.value })}
      />
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input 
            label={t('いつ')} 
            type="date"
            value={memory.happenedAt}
            onChange={(e) => onChange({ ...memory, happenedAt: e.target.value })}
          />
        </div>
        <div className="flex-1">
          <Input 
            label={t('どこで')} 
            placeholder={t('例: 渋谷のカフェ')} 
            value={memory.location}
            onChange={(e) => onChange({ ...memory, location: e.target.value })}
          />
        </div>
      </div>
      <Textarea 
        label={t('どんな思い出だったか')} 
        placeholder={t('自由に記述...')} 
        value={memory.description}
        onChange={(e) => onChange({ ...memory, description: e.target.value })}
      />
      
      <div className="flex flex-col gap-2 mt-2">
        <div className="flex justify-between items-end mb-1">
          <label className="text-sm font-bold">{t('思い出の画像 (最大5枚)')}</label>
          <span className="text-xs text-foreground/60 font-medium">{memory.imageUrls.length} / 5 {t('枚')}</span>
        </div>
        
        {memory.imageUrls.length > 0 && (
          <SortableImageList 
            images={memory.imageUrls} 
            onChange={(newUrls) => onChange({ ...memory, imageUrls: newUrls })} 
          />
        )}

        {memory.imageUrls.length < 5 && (
          <div className="flex justify-center mt-2">
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              multiple
              className="hidden" 
            />
            <Button 
              type="button" 
              onClick={() => fileInputRef.current?.click()} 
              variant="icon" 
              className="bg-primary/20 text-primary hover:bg-primary/30 shadow-sm px-6 h-[42px] rounded-full w-full"
              disabled={isUploading}
            >
              {isUploading ? <Icon name="sync" className="animate-spin" /> : <><Icon name="upload" className="mr-2" />{t('画像をアップロード')}</>}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
"""
content = content + memory_input_block

with open("src/app/person/add/page.tsx", "w", encoding="utf-8") as f:
    f.write(content)

