import React, { useEffect, useRef } from 'react';

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  autoResize?: boolean;
};

export const Textarea: React.FC<TextareaProps> = ({ label, className = '', id, autoResize = true, ...props }) => {
  const textareaId = id || props.name;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoResize && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [props.value, autoResize]);

  return (
    <div className="flex flex-col gap-2 w-[100%]">
      {label && (
        <label htmlFor={textareaId} className="text-sm font-bold ml-1">
          {label}
        </label>
      )}
      <textarea
        ref={textareaRef}
        id={textareaId}
        className={`input-field resize-none overflow-hidden min-h-[3rem] py-3 ${className}`}
        rows={3}
        {...props}
      />
    </div>
  );
};
