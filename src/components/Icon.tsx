import React from 'react';

type IconProps = React.HTMLAttributes<HTMLSpanElement> & {
  name: string;
  size?: number;
};

export const Icon: React.FC<IconProps> = ({ name, size = 24, className = '', style, ...props }) => {
  return (
    <span
      className={`material-symbols-rounded ${className}`}
      style={{ fontSize: `${size}px`, ...style }}
      {...props}
    >
      {name}
    </span>
  );
};
