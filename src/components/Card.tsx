import React from 'react';

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  noHover?: boolean;
};

export const Card: React.FC<CardProps> = ({ className = '', noHover = false, children, ...props }) => {
  return (
    <div className={`card-container ${noHover ? 'no-hover' : ''} ${className}`} {...props}>
      {children}
    </div>
  );
};
