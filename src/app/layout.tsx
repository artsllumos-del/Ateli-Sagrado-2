import React from 'react';
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ateliê Sagrado ERP',
  description:
    'Sistema ERP completo para gestão de produção artesanal de terços, artigos religiosos, artesanato sacro e pequenos ateliês.',
  openGraph: {
    title: 'Ateliê Sagrado ERP',
    description:
      'Sistema ERP completo para gestão de produção artesanal de terços, artigos religiosos, artesanato sacro e pequenos ateliês.',
    type: 'website',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Ateliê Sagrado ERP',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFFDF9',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;0,900;1,400;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-bg-app text-ink-900 antialiased">
        {children}
      </body>
    </html>
  );
}
