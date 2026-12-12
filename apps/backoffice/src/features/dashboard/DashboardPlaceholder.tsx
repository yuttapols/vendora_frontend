import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@vendora/api-client';
import { buttonVariants, Card, CardHeader, cn, IconTile } from '@vendora/ui';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MenuIcon } from '../../layouts/icons';
import { buildMenu } from '../../layouts/menu';
import { PageHeader } from '../../layouts/PageHeader';
import { useAuth } from '../../lib/auth-store';
import { roleOf } from '../../lib/capabilities';
import { getPublicShop } from '../settings/api';

const ICON: Record<string, string> = {
  settingsProfile: 'store',
  settingsHours: 'hours',
  settingsPayment: 'payments',
  settingsTheme: 'palette',
  staff: 'staff',
};

/** Iteration 1 has no sales yet (doc 04 §3.1 cards arrive with orders/payments): the way to what can be done now. */
export function DashboardPlaceholder() {
  const { t } = useTranslation();
  const me = useAuth((s) => s.me);
  const name = me?.user?.fullName || me?.user?.email || '';
  const slug = me?.company?.slug;
  // The same menu as the sidebar, so an employee is never sent to a page they may not open.
  const pages = (me ? buildMenu(me) : [])
    .flatMap((item) => item.children ?? [item])
    .filter((item) => item.to && ICON[item.key]);
  return (
    <>
      <PageHeader subtitle={t('dashboard.greeting', { name })} />
      <div className="grid items-stretch gap-6 lg:grid-cols-3">
        {pages.length ? (
          <Card className="lg:col-span-2">
            <CardHeader
              title={t('dashboard.setupTitle')}
              subtitle={t('dashboard.setupNote')}
              className="mb-2"
            />
            <ul className="-mx-3 divide-y divide-border">
              {pages.map((page) => (
                <li key={page.key}>
                  <Link
                    to={page.to!}
                    className="flex min-h-16 items-center gap-4 rounded-control px-3 py-3 transition-colors hover:bg-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <IconTile>
                      <MenuIcon name={ICON[page.key]!} />
                    </IconTile>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-foreground">
                        {t(`nav:${page.labelKey}`)}
                      </span>
                      <span className="block text-[0.8125rem] text-muted-foreground">
                        {t(`nav:about.${page.key}`)}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        {slug ? <ShopCard slug={slug} wide={!pages.length} canOpen={roleOf(me) === 'ADMIN_COMPANY'} /> : null}
      </div>
    </>
  );
}

const NOT_PUBLISHED = 'ER-002-005';

/** The shop's link once customers can use it; before that, the way to open the shop. */
function ShopCard({ slug, wide, canOpen }: { slug: string; wide: boolean; canOpen: boolean }) {
  const { t } = useTranslation();
  const shop = useQuery({
    queryKey: ['public-shop', slug],
    queryFn: () => getPublicShop(slug),
    // "Not open yet" is an answer, not a fault to try again.
    retry: (count, error) => count < 1 && !isNotPublished(error),
  });
  const closed = isNotPublished(shop.error);
  // Not known yet, or the server did not say: promise nothing.
  if (!shop.data && !closed) return null;
  return (
    <section
      aria-labelledby="shop-link"
      className={cn(
        'flex flex-col rounded-card bg-linear-160 from-banner-from from-40% to-banner-to p-5 text-white md:p-6',
        wide && 'lg:col-span-3',
      )}
    >
      <h2 id="shop-link" className="font-display text-base leading-6 font-bold">
        {t(closed ? 'dashboard.notOpenTitle' : 'dashboard.shopLink')}
      </h2>
      <p className="mt-1 text-sm text-banner-text">
        {t(
          closed ? (canOpen ? 'dashboard.notOpenAdmin' : 'dashboard.notOpenStaff') : 'dashboard.shopLinkNote',
        )}
      </p>
      {closed ? (
        canOpen ? (
          <div className="mt-auto pt-10">
            <Link to="/onboarding" className={buttonVariants({ variant: 'secondary' })}>
              {t('dashboard.finishSetup')}
            </Link>
          </div>
        ) : null
      ) : (
        <div className="mt-auto pt-10">
          <p className="font-display text-xl leading-8 font-bold break-words">
            {`${location.host}/s/`}
            <wbr />
            {slug}
          </p>
          {/* The storefront is another app, so a plain link. */}
          <a
            href={`/s/${slug}`}
            target="_blank"
            rel="noreferrer"
            className={cn(buttonVariants({ variant: 'secondary' }), 'mt-4')}
          >
            <ExternalLink aria-hidden className="size-4" />
            {t('dashboard.openShop')}
          </a>
        </div>
      )}
    </section>
  );
}

const isNotPublished = (error: unknown) => error instanceof ApiError && error.errorCode === NOT_PUBLISHED;
