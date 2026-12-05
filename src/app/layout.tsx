import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { Inter, Noto_Sans_Bengali } from 'next/font/google';
import Providers from '@/providers';
import './globals.css';

// Self-hosted by Next at build time: no render-blocking request to
// fonts.googleapis.com, no extra DNS/TLS handshake, works offline.
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-bengali',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MedBridge — Rural Healthcare Consultation Platform',
  description:
    'Connecting village patients in Bangladesh with qualified doctors through secure chat consultations.',
  icons: {
    icon: '/medbridge-icon.png',
    shortcut: '/medbridge-icon.png',
    apple: '/medbridge-icon.png',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${notoBengali.variable}`}
    >
      <head>
        {/* Warm up the TLS connection to the API before the first fetch. */}
        {apiUrl ? (
          <link rel="preconnect" href={apiUrl} crossOrigin="anonymous" />
        ) : null}
      </head>

      <body className="font-sans antialiased">
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
