import React from 'react';
import Linkify from 'linkify-react';
import { Icon } from '@/components/Icon';

interface LinkifiedTextProps {
  children: string;
}

export const LinkifiedText: React.FC<LinkifiedTextProps> = ({ children }) => {
  if (!children) return null;

  const options = {
    render: ({ attributes, content }: any) => {
      const { href, ...props } = attributes;
      // 'http://' や 'https://' を取り除いた短縮URLを表示用に作成することも可能だが、
      // content自体がLinkifyから文字列として渡されるのでそのまま使う
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 bg-primary/20 text-foreground dark:bg-foreground/10 dark:text-foreground px-2.5 py-0.5 rounded-full text-xs font-bold hover:bg-primary/40 dark:hover:bg-foreground/20 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 transition-all duration-200 mx-1 no-underline break-all max-w-[200px]"
          onClick={(e) => e.stopPropagation()}
          {...props}
        >
          <Icon name="link" size={14} />
          <span className="truncate">{content}</span>
        </a>
      );
    }
  };

  return (
    <Linkify options={options}>
      {children}
    </Linkify>
  );
};
