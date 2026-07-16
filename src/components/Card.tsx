import React, { forwardRef } from 'react';

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  noHover?: boolean;
};

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', noHover = false, children, ...props }, ref) => {
    return (
      <div ref={ref} className={`card-container ${noHover ? 'no-hover' : ''} ${className}`} {...props}>
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
