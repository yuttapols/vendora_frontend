'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { customerSession, UNKNOWN } from '../../lib/customer-session';
import { errorText } from '../../lib/messages';

/** "Log in" for guests, the member's name and log out for members. */
export function AccountLink({ slug }: { slug: string }) {
  const t = useTranslations('shop');
  const tc = useTranslations('common');
  const session = customerSession(slug);
  const { status, customer } = useSyncExternalStore(session.subscribe, session.getState, () => UNKNOWN);
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => void session.restore(), [session]);

  const action =
    'inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-sm font-semibold text-primary-readable hover:bg-muted';
  if (status === 'unknown') return null;
  if (status === 'guest') {
    return (
      <Link href={`/s/${slug}/login`} prefetch={false} className={action}>
        {t('auth.login')}
      </Link>
    );
  }
  return (
    <div className="flex min-w-0 items-center gap-1">
      {failure ? (
        <span role="alert" className="text-xs text-danger">
          {failure}
        </span>
      ) : (
        <span className="truncate text-sm">{t('account.hello', { name: customer?.displayName ?? '' })}</span>
      )}
      <button
        type="button"
        className={action}
        onClick={() => {
          setFailure(null);
          session.logout().catch((error: unknown) => setFailure(errorText(error, tc('failed'))));
        }}
      >
        {t('account.logout')}
      </button>
    </div>
  );
}
