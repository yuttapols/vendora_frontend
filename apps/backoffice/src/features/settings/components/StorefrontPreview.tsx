import { cn, toCssVars, type ThemePalette } from '@vendora/ui';
import { Plus } from 'lucide-react';
import type { CSSProperties } from 'react';
import { formatMoney } from '@vendora/i18n';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../../../lib/i18n';
import { initialOf } from '../../../lib/text';

/** Live mock of the shop page, coloured only through the palette's CSS variables. */
export function StorefrontPreview({
  palette,
  shopName,
  size,
}: {
  palette: ThemePalette;
  shopName: string;
  size: 'phone' | 'tablet';
}) {
  const { t } = useTranslation('settings');
  const style = toCssVars(palette) as CSSProperties;
  const items = [t('preview.item1'), t('preview.item2'), t('preview.item3'), t('preview.item4')];
  return (
    <div
      data-testid="storefront-preview"
      style={style}
      aria-label={t(size === 'phone' ? 'preview.phone' : 'preview.tablet')}
      role="img"
      className={cn(
        'overflow-hidden rounded-[1.75rem] border-8 border-brand-navy bg-white text-[#0B1E3F] shadow-lg',
        size === 'phone' ? 'w-64' : 'w-[26rem]',
      )}
    >
      <div className="bg-primary px-4 pb-4 pt-5 text-on-primary">
        <div className="flex items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/90 font-bold text-[var(--primary-text)]">
            {initialOf(shopName)}
          </span>
          <span className="min-w-0 flex-1 truncate font-semibold">{shopName}</span>
        </div>
        <span className="mt-2 inline-block rounded-full bg-white/20 px-2 py-0.5 text-[11px]">
          {t('preview.openNow')}
        </span>
      </div>
      <div className="flex gap-2 overflow-hidden px-3 py-3 text-xs">
        <span className="rounded-full bg-primary px-3 py-1 text-on-primary">{t('preview.categoryAll')}</span>
        <span className="rounded-full bg-primary-50 px-3 py-1 text-primary-800">
          {t('preview.category1')}
        </span>
        <span className="rounded-full bg-primary-50 px-3 py-1 text-primary-800">
          {t('preview.category2')}
        </span>
      </div>
      <div className={cn('grid gap-2 px-3 pb-4', size === 'phone' ? 'grid-cols-1' : 'grid-cols-2')}>
        {items.slice(0, size === 'phone' ? 3 : 4).map((name, i) => (
          <div key={name} className="flex items-center gap-2 rounded-xl border border-gray-200 p-2">
            <span className="size-10 shrink-0 rounded-lg bg-primary-100" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{name}</p>
              <p className="text-xs text-primary-700">
                {formatMoney(((i + 1) * 20 + 40) * 100, currentLocale())}
              </p>
            </div>
            <span className="grid size-7 place-items-center rounded-full bg-primary text-on-primary">
              <Plus aria-hidden className="size-4" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
