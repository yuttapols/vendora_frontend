import { dayName, type IsoDay } from '@vendora/i18n';
import { Badge, Button, cn, Switch } from '@vendora/ui';
import { CopyCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../../../lib/i18n';
import { useMsg } from '../../../lib/messages';
import { businessHourSchema, isOvernight, type BusinessHour } from '../schema';

const DEFAULT_OPEN = '10:00';
const DEFAULT_CLOSE = '20:00';

/** Seven rows, Monday first; close < open is shown as "past midnight", open = close is an error. */
export function BusinessHoursEditor({
  value,
  onChange,
}: {
  value: BusinessHour[];
  onChange: (next: BusinessHour[]) => void;
}) {
  const { t } = useTranslation('settings');
  const msg = useMsg();
  const locale = currentLocale();

  const update = (day: number, patch: Partial<BusinessHour>) =>
    onChange(value.map((d) => (d.dayOfWeek === day ? { ...d, ...patch } : d)));

  function applyToAll() {
    const source = value.find((d) => !d.closed && d.open && d.close);
    if (!source) return;
    onChange(value.map((d) => ({ ...d, closed: false, open: source.open, close: source.close })));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={applyToAll}>
          <CopyCheck aria-hidden className="size-4" />
          {t('hours.applyAll')}
        </Button>
      </div>
      <ul className="divide-y divide-dashed divide-border rounded-card border border-border bg-surface">
        {value.map((d) => {
          const name = dayName(d.dayOfWeek as IsoDay, locale);
          const issue = businessHourSchema.safeParse(d).error?.issues[0]?.message;
          return (
            <li
              key={d.dayOfWeek}
              role="group"
              aria-label={name}
              className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-36 items-center gap-3">
                <Switch
                  checked={!d.closed}
                  aria-label={t('hours.openOn', { day: name })}
                  onCheckedChange={(open) =>
                    update(
                      d.dayOfWeek,
                      open
                        ? { closed: false, open: d.open ?? DEFAULT_OPEN, close: d.close ?? DEFAULT_CLOSE }
                        : { closed: true, open: null, close: null },
                    )
                  }
                />
                <span className={cn('font-medium', d.closed && 'text-muted-foreground')}>{name}</span>
              </div>
              {d.closed ? (
                <span className="text-sm text-muted-foreground">{t('hours.closedAllDay')}</span>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="time"
                    step={300}
                    required
                    aria-label={t('hours.open')}
                    value={d.open ?? ''}
                    onChange={(e) => update(d.dayOfWeek, { open: e.target.value || null })}
                    className="min-h-11 rounded-control border border-field bg-surface px-3 text-base"
                  />
                  <span aria-hidden className="text-muted-foreground">
                    –
                  </span>
                  <input
                    type="time"
                    step={300}
                    required
                    aria-label={t('hours.close')}
                    aria-invalid={issue ? true : undefined}
                    value={d.close ?? ''}
                    onChange={(e) => update(d.dayOfWeek, { close: e.target.value || null })}
                    className="min-h-11 rounded-control border border-field bg-surface px-3 text-base aria-invalid:border-danger"
                  />
                  {isOvernight(d) ? <Badge tone="info">{t('hours.overnight')}</Badge> : null}
                  {issue ? (
                    <p role="alert" className="w-full text-xs text-danger">
                      {msg(issue)}
                    </p>
                  ) : null}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
