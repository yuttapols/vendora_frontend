import { Card } from '@vendora/ui';
import type { ReactNode } from 'react';
import { Brand } from '../../app/Brand';
import { ColorSchemeButton } from '../../layouts/ColorSchemeButton';
import { LanguageButton } from '../../layouts/LanguageButton';

/** Centered card in the colours of the landing page; works from 360px phones up (doc 04 §5). */
export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="brand flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6">
        {/* The landing page is another app, so a plain link. */}
        <a
          href="/"
          className="rounded-control focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Brand className="min-h-11 text-foreground" />
        </a>
        <div className="flex items-center gap-1">
          <ColorSchemeButton variant="ghost" />
          <LanguageButton variant="ghost" />
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-10 pt-4 sm:items-center">
        <Card className="h-auto w-full max-w-md p-6 sm:p-8 md:p-8">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </Card>
      </main>
    </div>
  );
}
