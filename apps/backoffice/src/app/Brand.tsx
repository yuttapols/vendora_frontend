import { cn } from '@vendora/ui';
import { useTranslation } from 'react-i18next';

/** Logo mark + name. The mark is public/icon.svg, the owner's own artwork, also used as the app icon. */
export function Brand({ className, nameClassName }: { className?: string; nameClassName?: string }) {
  const { t } = useTranslation();
  return (
    <span className={cn('flex min-w-0 items-center gap-3', className)}>
      <img src="/admin/icon.svg" alt="" width={36} height={36} className="size-9 shrink-0" />
      <span className={cn('font-display text-xl font-extrabold tracking-tight', nameClassName)}>
        {t('appName')}
      </span>
    </span>
  );
}
