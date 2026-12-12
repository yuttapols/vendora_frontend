import { cn, Dialog, DialogContent, DialogTitle } from '@vendora/ui';
import { Search } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { MenuIcon } from './icons';
import type { MenuItem } from './menu';

/** Jump to a page by typing its name (⌘K). Only pages that exist are offered. */
export function CommandPalette({
  items,
  open,
  onOpenChange,
}: {
  items: MenuItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="top-24 max-w-xl translate-y-0 p-0">
        <Finder items={items} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function Finder({ items, onDone }: { items: MenuItem[]; onDone: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useId();
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const pages = items
    .filter((i) => i.to && !i.disabled)
    .flatMap((i) => [i, ...(i.children ?? [])])
    .map((i) => ({ key: i.key, to: i.to ?? '/', icon: i.icon, label: t(`nav:${i.labelKey}`) }));
  const wanted = text.trim().toLocaleLowerCase();
  const found = pages.filter((p) => p.label.toLocaleLowerCase().includes(wanted));

  function go(to: string) {
    onDone();
    navigate(to);
  }
  function onKeyDown(e: KeyboardEvent) {
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (step && found.length) {
      e.preventDefault();
      setActive((active + step + found.length) % found.length);
    }
    const page = found[active];
    if (e.key === 'Enter' && page) {
      e.preventDefault();
      go(page.to);
    }
  }

  return (
    <>
      <DialogTitle className="sr-only">{t('search.label')}</DialogTitle>
      <label className="flex items-center gap-3 border-b border-border px-5">
        <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <input
          role="combobox"
          aria-label={t('search.label')}
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={found[active] ? `${id}-${found[active].key}` : undefined}
          autoComplete="off"
          maxLength={60}
          placeholder={t('search.placeholder')}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-14 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      <ul id={`${id}-list`} role="listbox" aria-label={t('menu.title')} className="p-2">
        {found.map((p, i) => (
          <li
            key={p.key}
            id={`${id}-${p.key}`}
            role="option"
            aria-selected={i === active}
            onClick={() => go(p.to)}
            onMouseMove={() => setActive(i)}
            className={cn(
              'flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 text-sm font-medium text-foreground',
              i === active && 'bg-primary-soft text-primary-readable',
            )}
          >
            <MenuIcon name={p.icon} />
            {p.label}
          </li>
        ))}
      </ul>
      {found.length ? null : (
        <p role="status" className="px-5 pb-6 text-center text-sm text-muted-foreground">
          {t('search.empty')}
        </p>
      )}
    </>
  );
}
