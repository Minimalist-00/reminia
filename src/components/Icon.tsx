import React from 'react';

type IconProps = React.HTMLAttributes<HTMLSpanElement> & {
  name: string;
  size?: number;
  filled?: boolean;
};

export const Icon: React.FC<IconProps> = ({ name, size = 24, filled = false, className = '', style, ...props }) => {
  return (
    <span
      className={`material-symbols-rounded flex-shrink-0 ${className}`}
      style={{ 
        fontSize: `${size}px`, 
        width: `${size}px`,
        height: `${size}px`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        ...(filled ? { fontVariationSettings: "'FILL' 1" } : {}),
        ...style 
      }}
      {...props}
    >
      {name}
    </span>
  );
};
