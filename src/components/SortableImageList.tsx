import React from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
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
import { Icon } from '@/components/Icon';

interface SortableImageItemProps {
  id: string; // URLをIDとして使う
  url: string;
  onRemove: () => void;
}

function SortableImageItem({ id, url, onRemove }: SortableImageItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="relative w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm cursor-grab active:cursor-grabbing"
    >
      <img src={url} alt="Memory" className="w-full h-full object-cover pointer-events-none select-none" style={{ WebkitUserDrag: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties} loading="lazy" decoding="async" />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-6 h-6 flex items-center justify-center p-0 hover:bg-black/70 transition-colors z-20 pointer-events-auto"
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}

interface SortableImageListProps {
  images: string[];
  onChange: (newImages: string[]) => void;
}

export function SortableImageList({ images, onChange }: SortableImageListProps) {
  const dndId = React.useId();
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 5, // 5px動いたらドラッグ開始。これによりクリックイベント（削除）が動くようにする
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = images.indexOf(active.id as string);
      const newIndex = images.indexOf(over.id as string);

      onChange(arrayMove(images, oldIndex, newIndex));
    }
  };

  const handleRemove = (url: string) => {
    onChange(images.filter((img) => img !== url));
  };

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={images} strategy={rectSortingStrategy}>
        <div className="flex flex-wrap gap-2">
          {images.map((url) => (
            <SortableImageItem
              key={url}
              id={url}
              url={url}
              onRemove={() => handleRemove(url)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
