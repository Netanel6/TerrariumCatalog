import type { Metadata } from 'next';
import { product } from '@/core/config/product';
import { shop } from '@/core/config/shop';
import { VinesHeader } from '@/feature/vines/presentation/VinesHeader';
import { SiteFooter } from '@/feature/shell/presentation/SiteFooter';
import { SiteHeader } from '@/feature/shell/presentation/SiteHeader';
import { WhatsAppFab } from '@/feature/shell/presentation/WhatsAppFab';
import './globals.css';

export const metadata: Metadata = {
  title: { default: product.name, template: `%s · ${product.name}` },
  description: product.description,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={product.lang} dir="rtl">
      <body>
        <a className="skipLink" href="#main">
          דלג לתוכן
        </a>
        <SiteHeader backdrop={<VinesHeader />} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        <WhatsAppFab href={shop.whatsappUrl} />
      </body>
    </html>
  );
}
