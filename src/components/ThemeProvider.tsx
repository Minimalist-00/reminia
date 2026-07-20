"use client";

import React, { useEffect } from 'react';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // 1. まずローカルストレージから即座に適用（ちらつき防止）
    const storedTheme = localStorage.getItem('reminia_theme');
    if (storedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (storedTheme === 'light') {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  return <>{children}</>;
}
