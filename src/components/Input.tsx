import React, { useState } from 'react';
import { Icon } from './Icon';

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  showTogglePassword?: boolean;
  rightElement?: React.ReactNode;
  onClear?: () => void;
};

export const Input: React.FC<InputProps> = ({ label, className = '', id, type, showTogglePassword, rightElement, onClear, ...props }) => {
  const inputId = id || props.name;
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword && showTogglePassword ? (showPassword ? 'text' : 'password') : type;
  
  const hasRightElement = rightElement || (isPassword && showTogglePassword) || onClear;

  return (
    <div className="flex flex-col gap-2 w-[100%]">
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold">
          {label}
        </label>
      )}
      <div className="relative w-[100%]">
        <input
          id={inputId}
          type={inputType}
          autoComplete={props.autoComplete || "off"}
          className={`input-field ${className} ${hasRightElement ? 'pr-10' : ''}`}
          {...props}
        />
        {isPassword && showTogglePassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-neutral-500 dark:hover:text-neutral-300 focus:outline-none flex items-center"
          >
            <Icon name={showPassword ? "visibility_off" : "visibility"} size={20} />
          </button>
        )}
        {rightElement && !isPassword && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
            {rightElement}
          </div>
        )}
        {onClear && props.value && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onClear();
            }}
            className={`absolute ${rightElement || (isPassword && showTogglePassword) || type === 'date' ? 'right-10' : 'right-3'} top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-neutral-400 dark:hover:text-neutral-200 focus:outline-none flex items-center bg-transparent`}
          >
            <Icon name="close" size={18} />
          </button>
        )}
      </div>
    </div>
  );
};
