import type { Metadata, Viewport } from "next";
import { M_PLUS_Rounded_1c } from "next/font/google";
import { cookies } from "next/headers";
import Script from "next/script";
import "./globals.css";
import LandscapeOverlay from '@/components/LandscapeOverlay';
import { createClient } from '@/utils/supabase/server';

const mPlusRounded = M_PLUS_Rounded_1c({
  weight: ["400", "500", "700", "800"],
  subsets: ["latin"],
  variable: "--font-m-plus-rounded",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://reminia.app"),
  title: "Reminia",
  description: "時間を超えた出会いを記録するアプリケーション",
  manifest: "/manifest.json", // PWAの準備
  openGraph: {
    title: "Reminia",
    description: "時間を超えた出会いを記録するアプリケーション",
    url: "https://reminia.app",
    siteName: "Reminia",
    locale: "ja_JP",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { Toaster } from "sonner";
import { AuthListener } from "@/components/AuthListener";
import { AppNavigation } from "@/components/AppNavigation";
import { AppLayoutWrapper } from "@/components/AppLayoutWrapper";
import { SWRProvider } from "@/components/SWRProvider";
import NextTopLoader from "nextjs-toploader";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const theme = cookieStore.get('reminia_theme')?.value;
  const isDark = theme === 'dark';

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  let initialProfile = null;
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    initialProfile = data;
  }

  const fallbackData = {
    'current-profile': initialProfile
  };

  return (
    <html lang="ja" className={`${mPlusRounded.variable} ${isDark ? 'dark' : ''}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
          rel="stylesheet"
        />
        {/* 初期ロード時のちらつき防止用スクリプト */}
        <Script
          id="theme-initializer"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('reminia_theme') === 'dark' || (!('reminia_theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark')
                } else {
                  document.documentElement.classList.remove('dark')
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] overflow-x-clip">
        <ThemeProvider>
          <LanguageProvider>
            <SWRProvider fallback={fallbackData}>
              <NextTopLoader color="var(--primary)" showSpinner={false} height={3} />
              <AppLayoutWrapper>
                <LandscapeOverlay />
                <AuthListener />
                <AppNavigation />
                {children}
                <Toaster richColors position="top-center" style={{ top: '76px' }} />
              </AppLayoutWrapper>
            </SWRProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
