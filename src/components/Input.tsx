import React, { useState } from 'react';
import { Icon } from './Icon';

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  showTogglePassword?: boolean;
};

export const Input: React.FC<InputProps> = ({ label, className = '', id, type, showTogglePassword, ...props }) => {
  const inputId = id || props.name;
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword && showTogglePassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="flex flex-col gap-2 w-[100%]">
      {label && (
        <label htmlFor={inputId} className="text-sm font-bold ml-1">
          {label}
        </label>
      )}
      <div className="relative w-[100%]">
        <input
          id={inputId}
          type={inputType}
          autoComplete={props.autoComplete || "off"}
          className={`input-field ${className} ${isPassword && showTogglePassword ? 'pr-10' : ''}`}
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
      </div>
    </div>
  );
};
