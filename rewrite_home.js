const fs = require('fs');

let content = fs.readFileSync('src/components/HomeClient.tsx', 'utf-8');

// 1. Add imports and SortablePersonCard component
const importSearch = `import { Database } from '@/types/database.types';\n\ntype Person = Database['public']['Tables']['people']['Row'];`;
const importReplace = `import { Database } from '@/types/database.types';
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
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type Person = Database['public']['Tables']['people']['Row'];

function SortablePersonCard({ 
  person, 
  displayableName, 
  navigatingPersonId, 
  uploadingPersonId, 
  hideIntimacy, 
  t, 
  onAvatarClick, 
  onCardClick 
}: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: person.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.8 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group">
      <div
        className="block"
        onClick={onCardClick}
      >
        <Card className={\`flex items-center gap-3 cursor-pointer pr-10 \${navigatingPersonId === person.id ? 'is-navigating' : ''} \${isDragging ? 'shadow-lg border-primary/50' : ''}\`}>
          <div 
            className={\`w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 text-base overflow-hidden shadow-sm relative group/avatar \${uploadingPersonId === person.id ? 'opacity-50 pointer-events-none' : ''}\`}
            onClick={(e) => {
              e.stopPropagation();
              onAvatarClick(e, person.id);
            }}
          >
            {uploadingPersonId === person.id && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-20">
                <Icon name="progress_activity" size={20} className="animate-spin text-white" />
              </div>
            )}
            {person.avatar_url ? (
              <img src={person.avatar_url} alt={displayableName} className="w-full h-full object-cover group-hover/avatar:opacity-50 transition-opacity" />
            ) : (
              <Icon name="mood" size={24} className="opacity-70 group-hover/avatar:opacity-40 transition-opacity" />
            )}
            <div className="absolute inset-0 bg-black/40 hidden group-hover/avatar:flex items-center justify-center rounded-full transition-opacity z-10">
              <Icon name="edit" size={18} className="text-white opacity-90" />
            </div>
          </div>
          <div className="flex-1 min-w-0 py-2">
            <div className="flex items-baseline gap-1.5">
              {person.country_code && <span className="text-sm" title={person.country_code}>{getFlagEmoji(person.country_code)}</span>}
              <h2 className="text-base font-bold truncate">{displayableName}</h2>
            </div>
            <div className="flex flex-wrap gap-1 mt-1">
              {person.tags?.map((tag: string) => (
                <span 
                  key={tag} 
                  className="tag-badge text-[10px] px-1.5 py-0.5"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 justify-center h-full py-0.5">
            {!hideIntimacy && (
              <div className="flex gap-0.5 text-yellow-400">
                {person.closeness === 'special' && (
                  <div className="flex items-center gap-0.5 bg-pink-100 text-pink-600 px-1.5 py-0.5 rounded-full text-[9px] font-bold border border-pink-200 shadow-sm">
                    <Icon name="favorite" size={12} />
                    {t('特別')}
                  </div>
                )}
                {person.closeness === 'level_3' && <><Icon name="star" size={14} /><Icon name="star" size={14} /><Icon name="star" size={14} /></>}
                {person.closeness === 'level_2' && <><Icon name="star" size={14} /><Icon name="star" size={14} /></>}
                {person.closeness === 'level_1' && <Icon name="star" size={14} />}
              </div>
            )}
          </div>
        </Card>
      </div>

      <div 
        {...attributes} 
        {...listeners} 
        className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 opacity-60 hover:opacity-100 transition-opacity touch-none z-10"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
      >
        <Icon name="drag_indicator" size={20} />
      </div>
    </div>
  );
}`;

content = content.replace(importSearch, importReplace);

// 2. Default sortBy
const sortBySearch = `const [sortBy, setSortBy] = useState<string>('created_at_desc');`;
const sortByReplace = `const [sortBy, setSortBy] = useState<string>('custom');`;
content = content.replace(sortBySearch, sortByReplace);

// 3. activeFilters reset
const activeFilterSearch = `if (sortBy !== 'created_at_desc') {`;
const activeFilterReplace = `if (sortBy !== 'custom') {`;
content = content.replace(activeFilterSearch, activeFilterReplace);

const resetSearch1 = `setSortBy('created_at_desc')`;
const resetReplace1 = `setSortBy('custom')`;
content = content.replaceAll(resetSearch1, resetReplace1);

// 4. sortLabels options
const sortLabelsSearch = `const sortLabels: Record<string, string> = {`;
const sortLabelsReplace = `const sortLabels: Record<string, string> = {
    'custom': t('カスタム'),`;
content = content.replace(sortLabelsSearch, sortLabelsReplace);

// 5. Select options
const selectSearch = `<option value="created_at_desc">{t('追加順 (新)')}</option>`;
const selectReplace = `<option value="custom">{t('カスタム')}</option>\n                <option value="created_at_desc">{t('追加順 (新)')}</option>`;
content = content.replace(selectSearch, selectReplace);

// 6. Sorting logic
const sortSwitchSearch = `switch (sortBy) {`;
const sortSwitchReplace = `switch (sortBy) {
      case 'custom': {
        const orderA = a.custom_order ?? 0;
        const orderB = b.custom_order ?? 0;
        const diff = orderB - orderA; // Descending order (largest first)
        return diff !== 0 ? diff : fallback;
      }`;
content = content.replace(sortSwitchSearch, sortSwitchReplace);

// 7. Sensors and drag end logic inside HomeClient
const homeClientTopSearch = `export function HomeClient({ initialPeople }: { initialPeople: Person[] }) {`;
const homeClientTopReplace = `export function HomeClient({ initialPeople }: { initialPeople: Person[] }) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      // Find current indices in sortedPeople
      const oldIndex = sortedPeople.findIndex((p) => p.id === active.id);
      const newIndex = sortedPeople.findIndex((p) => p.id === over.id);
      
      if (oldIndex !== -1 && newIndex !== -1) {
        // We only support custom ordering in 'custom' sort mode. 
        // If they drag in another mode, we could just ignore or force switch to custom.
        // Let's assume we allow it and force switch to custom later if needed, 
        // but for now, we just update custom_order.
        
        const newArray = arrayMove(sortedPeople, oldIndex, newIndex);
        const prevItem = newArray[newIndex - 1];
        const nextItem = newArray[newIndex + 1];
        
        let newCustomOrder = 0;
        if (prevItem && nextItem) {
          newCustomOrder = ((prevItem.custom_order || 0) + (nextItem.custom_order || 0)) / 2;
        } else if (prevItem) {
          newCustomOrder = (prevItem.custom_order || 0) - 1000;
        } else if (nextItem) {
          newCustomOrder = (nextItem.custom_order || 0) + 1000;
        } else {
          newCustomOrder = Date.now() / 1000;
        }

        // Optimistically update local SWR state
        mutate('people', (current: any) => {
          if (!Array.isArray(current)) return current;
          return current.map(p => 
            p.id === active.id ? { ...p, custom_order: newCustomOrder } : p
          );
        }, false);
        
        // Ensure we are in custom sort mode
        if (sortBy !== 'custom') {
          setSortBy('custom');
        }

        // Send to backend
        const { error } = await supabase
          .from('people')
          .update({ custom_order: newCustomOrder })
          .eq('id', active.id);
          
        if (error) {
          console.error("Sort update error:", error);
          toast.error(t('エラー'), { description: t('並び替えの保存に失敗しました') });
          mutate('people'); // Revert
        }
      }
    }
  };
`;
content = content.replace(homeClientTopSearch, homeClientTopReplace);

// 8. Grid rendering
const regex = /<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">[\s\S]*?<\/div>\n      \)\}/;

const gridReplace = `<DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={sortedPeople.map(p => p.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {sortedPeople.map((person) => (
                <SortablePersonCard
                  key={person.id}
                  person={person}
                  displayableName={person.name || 'Unknown'}
                  navigatingPersonId={navigatingPersonId}
                  uploadingPersonId={uploadingPersonId}
                  hideIntimacy={hideIntimacy}
                  t={t}
                  onAvatarClick={handleAvatarClick}
                  onCardClick={() => {
                    sessionStorage.setItem('timeless_scrollPos', window.scrollY.toString());
                    setNavigatingPersonId(person.id);
                    router.push(\`/person/\${person.id}\`);
                  }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}`;
content = content.replace(regex, gridReplace);

fs.writeFileSync('src/components/HomeClient.tsx', content);
console.log('HomeClient.tsx patched successfully.');
