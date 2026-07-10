import React, { useState, useCallback } from 'react';

interface ImageDropzoneProps {
  onDrop: (files: File[]) => void;
  children: React.ReactNode;
  className?: string;
}

export function ImageDropzone({ onDrop, children, className = '' }: ImageDropzoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files).filter(file => 
        file.type.startsWith('image/')
      );
      if (files.length > 0) {
        onDrop(files);
      }
    }
  }, [onDrop]);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`${className} transition-all duration-200 ${
        isDragOver ? 'outline-dashed outline-2 outline-primary outline-offset-4 bg-primary/5 rounded-xl' : ''
      }`}
    >
      {children}
    </div>
  );
}
