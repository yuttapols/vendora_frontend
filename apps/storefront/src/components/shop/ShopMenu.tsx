import type { Menu, MenuOptionGroup, MenuProduct } from '@vendora/api-client';
import type { Locale } from '@vendora/i18n';
import { UtensilsCrossed, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatBaht, httpsImage, visibleCategories } from '../../lib/menu';

// A Server Component with no browser code at all: the shop page's JS budget is nearly spent. Category
// chips are plain #anchors, and a product's detail is a native popover (bottom sheet on phones) opened by
// its row through popovertarget. Read only in Iteration 2: there is nothing to order with yet.

/** The first few list pictures load at once (likely on screen); the rest, and every detail picture, wait. */
const EAGER_IMAGES = 4;

export function ShopMenu({ menu, locale }: { menu: Menu; locale: Locale }) {
  const t = useTranslations('shop.menu');
  const categories = visibleCategories(menu);
  if (categories.length === 0) {
    return (
      <section className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-12 text-center">
        <UtensilsCrossed aria-hidden className="size-10 text-primary-readable" />
        <h1 className="text-xl font-bold">{t('empty')}</h1>
        <p className="max-w-md leading-relaxed text-muted-foreground">{t('emptyBody')}</p>
      </section>
    );
  }
  let shown = 0;
  return (
    <section aria-labelledby="menu-title" className="min-w-0">
      <h1 id="menu-title" className="sr-only">
        {t('title')}
      </h1>
      <nav
        aria-label={t('categories')}
        className="sticky top-0 z-[1] -mx-4 overflow-x-auto bg-background/95 px-4 py-2 backdrop-blur"
      >
        <ul className="flex gap-2">
          {categories.map((c) => (
            <li key={c.id} className="shrink-0">
              <a
                href={`#category-${c.id}`}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {c.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-col gap-6 pt-2">
        {categories.map((c) => (
          <section
            key={c.id}
            id={`category-${c.id}`}
            aria-labelledby={`category-${c.id}-title`}
            className="scroll-mt-16"
          >
            <h2 id={`category-${c.id}-title`} className="px-1 pb-2 text-lg font-bold break-words">
              {c.name}
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {c.products.map((p) => (
                <li key={p.id}>
                  <ProductRow product={p} locale={locale} eager={shown++ < EAGER_IMAGES} />
                  <ProductDetail product={p} locale={locale} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

/** "หมด" when sold out, "ไม่พร้อมจำหน่าย" when switched off; never how many are left (Q4). */
function StateBadge({ product }: { product: MenuProduct }) {
  const t = useTranslations('shop.menu');
  if (product.orderable) return null;
  return (
    <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {product.soldOut ? t('soldOut') : t('notAvailable')}
    </span>
  );
}

/**
 * The picture over a placeholder. A URL that fails to load (e.g. a missing Cloudinary transformation) would
 * show the browser's broken-image icon; only a broken <img> draws ::after, which covers it with plain muted.
 */
function Picture({ url, className, eager }: { url: string | null; className: string; eager: boolean }) {
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden bg-muted ${className}`}>
      <UtensilsCrossed aria-hidden className="size-6 text-muted-foreground" />
      {url ? (
        <img
          src={url}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="absolute inset-0 size-full object-cover after:absolute after:inset-0 after:bg-muted after:content-['']"
        />
      ) : null}
    </span>
  );
}

function ProductRow({ product, locale, eager }: { product: MenuProduct; locale: Locale; eager: boolean }) {
  const off = !product.orderable;
  return (
    <button
      type="button"
      popoverTarget={`product-${product.id}`}
      aria-haspopup="dialog"
      data-orderable={String(product.orderable)}
      className={`flex min-h-24 w-full items-start gap-3 rounded-2xl border border-border bg-surface p-3 text-left hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${off ? 'text-muted-foreground' : ''}`}
    >
      <Picture
        url={httpsImage(product.thumbnailUrl)}
        eager={eager}
        className={`size-20 rounded-xl ${off ? 'opacity-50 grayscale' : ''}`}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-start justify-between gap-2">
          <span className="font-semibold break-words">{product.name}</span>
          <StateBadge product={product} />
        </span>
        {product.description ? (
          <span className="line-clamp-2 text-sm break-words text-muted-foreground">
            {product.description}
          </span>
        ) : null}
        <span className="font-semibold">{formatBaht(product.priceSatang, locale)}</span>
      </span>
    </button>
  );
}

function ProductDetail({ product, locale }: { product: MenuProduct; locale: Locale }) {
  const t = useTranslations('shop.menu');
  const id = `product-${product.id}`;
  const image = httpsImage(product.imageUrl) ?? httpsImage(product.thumbnailUrl);
  const groups = product.optionGroups ?? [];
  return (
    <div
      id={id}
      popover="auto"
      role="dialog"
      aria-labelledby={`${id}-title`}
      className="inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50 sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-2xl"
    >
      <div className="relative">
        {image ? <Picture url={image} eager={false} className="aspect-[4/3] w-full" /> : null}
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          aria-label={t('close')}
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-surface/90 text-foreground shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div className={`flex items-start gap-2 ${image ? '' : 'pr-12'}`}>
          <h3 id={`${id}-title`} className="flex-1 text-lg font-bold break-words">
            {product.name}
          </h3>
          <StateBadge product={product} />
        </div>
        <p className="text-lg font-semibold">{formatBaht(product.priceSatang, locale)}</p>
        {product.description ? (
          <p className="leading-relaxed break-words text-muted-foreground">{product.description}</p>
        ) : null}
        {groups.map((g) => (
          <OptionGroupView key={g.id} group={g} locale={locale} />
        ))}
        <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">{t('orderSoon')}</p>
      </div>
    </div>
  );
}

function OptionGroupView({ group, locale }: { group: MenuOptionGroup; locale: Locale }) {
  const t = useTranslations('shop.menu');
  const rule =
    group.minSelect === 0
      ? t('pickOptional', { max: group.maxSelect })
      : group.minSelect === group.maxSelect
        ? t('pickExactly', { count: group.minSelect })
        : t('pickRange', { min: group.minSelect, max: group.maxSelect });
  return (
    <section className="flex flex-col gap-1 border-t border-border pt-3">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="font-semibold break-words">{group.name}</h4>
        <span className="shrink-0 text-xs text-muted-foreground">{rule}</span>
      </div>
      <ul className="flex flex-col">
        {group.options.map((o) => (
          <li
            key={o.id}
            aria-disabled={o.available ? undefined : 'true'}
            className={`flex min-h-11 items-center justify-between gap-2 text-sm ${o.available ? '' : 'text-muted-foreground'}`}
          >
            <span className={`break-words ${o.available ? '' : 'line-through'}`}>{o.name}</span>
            <span className="flex shrink-0 items-center gap-2">
              {o.available ? null : <span className="text-xs">{t('soldOut')}</span>}
              {o.priceDeltaSatang > 0 ? (
                <span>{t('priceDelta', { price: formatBaht(o.priceDeltaSatang, locale) })}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
