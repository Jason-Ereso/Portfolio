import type { Metadata, Viewport } from 'next';
import { Big_Shoulders, Schibsted_Grotesk } from 'next/font/google';
import { SideNav } from '@/components/SideNav';
import { PROFILE, SITE_URL } from '@/lib/profile';
import './globals.css';

const display = Big_Shoulders({ subsets: ['latin'], variable: '--font-display', axes: ['opsz'], adjustFontFallback: false });
const text = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-text' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${PROFILE.name} · Video Editor`, template: `%s · ${PROFILE.name}` },
  description: 'Ads, UGC and Reels edited by Jason Ereso. Scroll the reel, like, comment, and get in touch.',
};

export const viewport: Viewport = { themeColor: '#17141f', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <SideNav />
        {children}
      </body>
    </html>
  );
}
