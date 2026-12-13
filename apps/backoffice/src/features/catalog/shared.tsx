import { safeHttpUrl } from '@vendora/api-client';
import { StatusPill, Switch, toast } from '@vendora/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImageOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../lib/auth-store';
import { roleOf } from '../../lib/capabilities';
import { errorText, msg } from '../../lib/messages';
import { catalogKeys, setAvailability } from './api';
import './locales';

/** Only the shop admin edits the catalog; an employee looks and flips "sold out" (design §7). */
export function useIsShopAdmin(): boolean {
  return useAuth((s) => roleOf(s.me) === 'ADMIN_COMPANY');
}

/** 6550 → "65.5", for a baht input. */
export function satangToInput(satang: number): string {
  return satang % 100 === 0 ? String(satang / 100) : (satang / 100).toFixed(2);
}

/** 56×40 picture of a product (doc 04 §3); a grey box when it has none. Only http(s) URLs are used. */
export function Thumb({ url, className = 'h-10 w-14' }: { url?: string | null; className?: string }) {
  const src = url ? safeHttpUrl(url) : null;
  return src ? (
    <img src={src} alt="" loading="lazy" className={`${className} shrink-0 rounded-md object-cover`} />
  ) : (
    <span
      className={`${className} grid shrink-0 place-items-center rounded-md bg-muted text-muted-foreground`}
    >
      <ImageOff aria-hidden className="size-4" />
    </span>
  );
}

/** "Sold out" and "low" come from the server (BR-S7, BR-S8); never worked out here. */
export function StockBadge({ soldOut, lowStock }: { soldOut: boolean; lowStock: boolean }) {
  const { t } = useTranslation('catalog');
  if (soldOut) return <StatusPill tone="danger">{t('stock.soldOut')}</StatusPill>;
  if (lowStock) return <StatusPill tone="warning">{t('stock.low')}</StatusPill>;
  return null;
}

/** The "for sale / sold out" switch: the one catalog change an employee may make. */
export function AvailabilitySwitch({
  id,
  name,
  available,
}: {
  id: number;
  name: string;
  available: boolean;
}) {
  const { t } = useTranslation('catalog');
  const queryClient = useQueryClient();
  const toggle = useMutation({
    mutationFn: (next: boolean) => setAvailability(id, next),
    onSuccess: async () => {
      toast.success(msg('success.saved'));
      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
    onError: (error) => toast.error(errorText(error, t('failed'))),
  });
  const on = toggle.isPending ? !!toggle.variables : available;
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <Switch
        aria-label={t('products.availableOf', { name })}
        checked={on}
        disabled={toggle.isPending}
        onCheckedChange={(next) => toggle.mutate(next)}
      />
      <span className={on ? 'text-foreground' : 'text-muted-foreground'}>
        {on ? t('products.forSale') : t('products.notForSale')}
      </span>
    </label>
  );
}
