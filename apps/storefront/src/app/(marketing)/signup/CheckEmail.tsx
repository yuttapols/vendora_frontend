'use client';

import { ApiError } from '@vendora/api-client';
import { Button } from '@vendora/ui/button';
import { MailCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { errorText } from '../../../lib/messages';
import { resendVerification } from './api';

export function CheckEmail({ email, msg }: { email: string; msg: (key: string) => string }) {
  const t = useTranslations('signup.checkEmail');
  const tc = useTranslations('common');
  const heading = useRef<HTMLHeadingElement>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useState(0);

  // The form is gone, so move focus to what replaced it.
  useEffect(() => heading.current?.focus(), []);
  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function resend() {
    setSending(true);
    try {
      await resendVerification(email);
      setNotice({ ok: true, text: msg('success.email.sent') });
    } catch (error) {
      if (error instanceof ApiError && error.retryAfter) setWait(error.retryAfter);
      setNotice({ ok: false, text: errorText(error, tc('failed')) });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex flex-col items-center gap-4 rounded-card border border-border bg-surface p-8 text-center">
      <MailCheck aria-hidden className="size-12 text-primary-readable" />
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold text-foreground outline-none">
        {t('title')}
      </h1>
      <p className="max-w-md leading-relaxed break-words">{t('body', { email })}</p>
      <p className="text-sm text-muted-foreground">{t('spam')}</p>
      <Button variant="secondary" disabled={sending || wait > 0} onClick={() => void resend()}>
        {wait > 0 ? t('resendIn', { seconds: wait }) : t('resend')}
      </Button>
      {notice ? (
        <p role={notice.ok ? 'status' : 'alert'} className={notice.ok ? 'text-sm' : 'text-sm text-danger'}>
          {notice.text}
        </p>
      ) : null}
    </section>
  );
}
