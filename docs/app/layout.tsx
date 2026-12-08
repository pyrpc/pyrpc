import { RootProvider } from 'fumadocs-ui/provider/next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { SiteHeader } from '@/components/site-header';
import { NonDocsLayout } from '@/components/non-docs-layout';
import './global.css';
import type { ReactNode } from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'pyRPC - Type-Safe APIs for Python',
    template: '%s | pyRPC',
  },
  description: 'Define procedures in Python. Consume them in TypeScript with full type safety. No schema drift, no codegen pipelines.',
  openGraph: {
    title: 'pyRPC - Type-Safe APIs for Python',
    description: 'Define procedures in Python. Consume them in TypeScript with full type safety. No schema drift, no codegen pipelines.',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground" suppressHydrationWarning>
        <RootProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[400] focus:rounded-md focus:bg-neutral-900 focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-2 dark:focus:bg-white dark:focus:text-black dark:focus:ring-neutral-500 dark:focus:ring-offset-black"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main-content" tabIndex={-1} className="relative z-10 focus:outline-none">
            <NonDocsLayout>
              {children}
            </NonDocsLayout>
          </main>
        </RootProvider>
      </body>
    </html>
  );
}
