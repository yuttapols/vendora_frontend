import { useQuery } from '@tanstack/react-query';
import { Button, buttonVariants, Notice, toast } from '@vendora/ui';
import { Copy, Download, Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAuth } from '../../lib/auth-store';
import { hasCapability } from '../../lib/capabilities';
import { isNotPublished, usePublicShop } from './queries';
import { Pending, SettingsSection } from './SettingsLayout';

// Big enough for a printed sign; level M still reads with a little dirt or a crease on it.
const PICTURE = { width: 1200, margin: 4, errorCorrectionLevel: 'M' } as const;

/** The code customers scan to open the shop page: to show, download or print, at any time. */
export function ShopQrPage() {
  const { t } = useTranslation('settings');
  const me = useAuth((s) => s.me);
  const slug = me?.company?.slug ?? '';
  const name = me?.company?.name ?? '';
  // The shop page is on the same address as the back office.
  const link = `${location.origin}/s/${slug}`;
  const shop = usePublicShop(slug);
  const picture = useQuery({
    queryKey: ['shop-qr', link],
    queryFn: () => QRCode.toDataURL(link, PICTURE),
    staleTime: Infinity,
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t('qr.copied'));
    } catch {
      toast.error(t('qr.copyFailed'));
    }
  }

  return (
    <SettingsSection title={t('qr.title')} description={t('qr.description')}>
      {picture.data ? (
        <div className="flex flex-col gap-6">
          {isNotPublished(shop.error) ? (
            <Notice tone="warning" role="note" title={t('qr.notOpen')}>
              <p>{t('qr.notOpenNote')}</p>
              <Link
                to="/onboarding"
                className="inline-flex min-h-11 items-center font-semibold text-primary-readable hover:underline"
              >
                {t('qr.finishSetup')}
              </Link>
            </Notice>
          ) : null}
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            {/* Always dark on white: many phones cannot read a light code on a dark page. */}
            <img
              src={picture.data}
              alt={t('qr.alt', { name })}
              className="size-56 shrink-0 rounded-card border border-border bg-white"
            />
            <div className="flex w-full min-w-0 flex-col gap-4">
              <div>
                <p className="text-sm text-muted-foreground">{t('qr.link')}</p>
                <p className="font-semibold break-all text-foreground select-all">{link}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => window.print()}>
                  <Printer aria-hidden className="size-4" />
                  {t('qr.print')}
                </Button>
                <a
                  href={picture.data}
                  download={`qr-${slug}.png`}
                  className={buttonVariants({ variant: 'secondary' })}
                >
                  <Download aria-hidden className="size-4" />
                  {t('qr.download')}
                </a>
                <Button variant="secondary" onClick={() => void copy()}>
                  <Copy aria-hidden className="size-4" />
                  {t('qr.copy')}
                </Button>
              </div>
            </div>
          </div>
          <PrintedSign
            name={name}
            picture={picture.data}
            // Customers of a table shop order with the code on their table; this one shows them the menu.
            purpose={hasCapability(me, 'TABLE_ORDERING') ? 'qr.poster.menu' : 'qr.poster.order'}
          />
        </div>
      ) : (
        <Pending query={picture} />
      )}
    </SettingsSection>
  );
}

/** One A4 page, seen only on paper (`print-sheet` in index.css), in both languages for every customer. */
function PrintedSign({ name, picture, purpose }: { name: string; picture: string; purpose: string }) {
  const { t } = useTranslation('settings');
  return createPortal(
    <div className="print-sheet" aria-hidden>
      <p className="max-w-full text-[32pt] leading-tight font-bold break-words">{name}</p>
      <img src={picture} alt="" className="size-[120mm]" />
      <p className="text-[24pt] leading-tight font-bold">{t(purpose, { lng: 'th' })}</p>
      <p className="text-[18pt] leading-tight">{t(purpose, { lng: 'en' })}</p>
    </div>,
    document.body,
  );
}
