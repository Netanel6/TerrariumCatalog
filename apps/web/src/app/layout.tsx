import type { Metadata } from 'next';
import { isProdBuild } from '@/core/config/firebase';
import { product } from '@/core/config/product';
import { VinesHeader } from '@/feature/vines/presentation/VinesHeader';
import { DevBanner } from '@/feature/shell/presentation/DevBanner';
import { SiteFooter } from '@/feature/shell/presentation/SiteFooter';
import { SiteHeader } from '@/feature/shell/presentation/SiteHeader';
import { SelectionBar } from '@/feature/selection/presentation/SelectionBar';
import { SelectionProvider } from '@/feature/selection/presentation/SelectionProvider';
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
      <head>
        {/* Opts out of browser auto-darkening, which darkened some cards and not others. */}
        <meta name="color-scheme" content="light" />
        {/* Coming back to the catalog from a plant: hide the page until the catalog is back at the
            place the visitor left, so the top of the page never shows. Runs before first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(sessionStorage.getItem('terrarium.restoreY.v1')!==null){history.scrollRestoration='manual';document.documentElement.setAttribute('data-returning','');setTimeout(function(){document.documentElement.removeAttribute('data-returning')},2500);}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <SelectionProvider>
          <a className="skipLink" href="#main">
            דלג לתוכן
          </a>
          {isProdBuild ? null : <DevBanner />}
          <SiteHeader backdrop={<VinesHeader />} />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter />
          <WhatsAppFab />
          <SelectionBar />
        </SelectionProvider>
      </body>
    </html>
  );
}
