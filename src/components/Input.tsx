import React from 'react';

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
};

export const Input: React.FC<InputProps> = ({ label, className = '', id, ...props }) => {
  const inputId = id || props.name;
  
  return (
    <div className="flex flex-col gap-2 w-full">
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold ml-1">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`input-field ${className}`}
        {...props}
      />
    </div>
  );
};
