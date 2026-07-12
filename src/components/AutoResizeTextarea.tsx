"use client";

import React, { useRef, useEffect } from 'react';

export const AutoResizeTextarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, value, onChange, ...props }, forwardedRef) => {
    const internalRef = useRef<HTMLTextAreaElement>(null);
    const ref = (forwardedRef as React.MutableRefObject<HTMLTextAreaElement>) || internalRef;

    const adjustHeight = () => {
      const textarea = ref.current;
      if (textarea) {
        // Reset height to correctly measure scrollHeight when text is removed
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
      }
    };

    useEffect(() => {
      adjustHeight();
    }, [value]);

    return (
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => {
          adjustHeight();
          if (onChange) onChange(e);
        }}
        className={`overflow-y-auto ${className || ''}`}
        {...props}
      />
    );
  }
);

AutoResizeTextarea.displayName = 'AutoResizeTextarea';
