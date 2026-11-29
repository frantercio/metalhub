import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { Toaster } from '@metalhub/ui';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: {
    default: 'MetalHub | Onde a indústria encontra soldadores certificados',
    template: '%s | MetalHub',
  },
  description: 'Marketplace especializado em soldagem, caldeiraria e inspeção industrial. Conectamos profissionais certificados (AWS, ASME, Petrobras) com a indústria de óleo & gás, naval, estrutural e offshore.',
  keywords: ['soldagem', 'caldeiraria', 'inspeção industrial', 'AWS CWI', 'ASME IX', 'Petrobras', 'offshore', 'tubulação', 'vasos de pressão', 'marketplace'],
  authors: [{ name: 'MetalHub' }],
  creator: 'MetalHub',
  publisher: 'MetalHub',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: '/',
    siteName: 'MetalHub',
    title: 'MetalHub | Onde a indústria encontra soldadores certificados',
    description: 'Marketplace especializado em soldagem, caldeiraria e inspeção industrial.',
    images: [
      {
        url: '/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'MetalHub - Marketplace de Soldagem Industrial',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MetalHub | Onde a indústria encontra soldadores certificados',
    description: 'Marketplace especializado em soldagem, caldeiraria e inspeção industrial.',
    images: ['/images/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/assets/icons/favicon.svg', type: 'image/svg+xml' },
      { url: '/assets/icons/favicon-32x32.png', sizes: '32x32' },
      { url: '/assets/icons/favicon-16x16.png', sizes: '16x16' },
    ],
    apple: [{ url: '/assets/icons/apple-touch-icon.png', sizes: '180x180' }],
    other: [
      { rel: 'manifest', url: '/manifest.json' },
      { rel: 'mask-icon', url: '/assets/icons/favicon.svg', color: '#f97316' },
    ],
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#f97316',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" class={`${plusJakartaSans.variable} scroll-smooth`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.metalhub.com.br" />
        <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          media="print"
          onLoad="this.media='all'"
        />
        <noscript>
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          />
        </noscript>
      </head>
      <body className="font-sans antialiased text-surface-900 bg-surface-50 min-h-screen flex flex-col">
        <Toaster />
        {children}
      </body>
    </html>
  );
}