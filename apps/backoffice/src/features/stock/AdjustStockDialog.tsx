import { useQueryClient } from '@tanstack/react-query';
import { ApiError, validation, type StockRow } from '@vendora/api-client';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Form,
  FormField,
  Input,
  cn,
  only,
  toast,
  useZodForm,
} from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { authApi } from '../../lib/api';
import { authStore } from '../../lib/auth-store';
import { currentLocale } from '../../lib/i18n';
import { errorText, fieldText, msg, useMsg } from '../../lib/messages';
import { catalogKeys } from '../catalog/api';
import { adjustStock, stockKeys } from './api';

type AdjustInput = z.input<typeof validation.stockAdjustSchema>;
type AdjustOutput = z.output<typeof validation.stockAdjustSchema>;

const OUT_OF_RANGE = 'ER-003-008';
const PERMISSION_DENIED = 'ER-001-014';
const NOT_TRACKED = 'ER-003-007';

/** The shop took the permission away while this page was open: ask /auth/me again so the buttons follow. */
async function reloadMe() {
  try {
    const me = await authApi.me();
    authStore.setState({ me });
  } catch {
    // the next page load asks again
  }
}

export function AdjustStockDialog({
  row,
  onOpenChange,
}: {
  row: StockRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('stock');
  return (
    <Dialog open={row !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('adjust.title', { name: row?.name ?? '' })}</DialogTitle>
        <DialogDescription>{t('adjust.description')}</DialogDescription>
        {row ? <AdjustForm key={row.productId} row={row} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

const choice = (active: boolean) =>
  cn(
    'tap-target flex min-h-control flex-1 cursor-pointer items-center justify-center rounded-lg px-3 text-sm font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring',
    active ? 'bg-surface text-foreground shadow-card' : 'text-muted-foreground',
  );

function AdjustForm({ row, onDone }: { row: StockRow; onDone: () => void }) {
  const { t } = useTranslation('stock');
  const m = useMsg();
  const queryClient = useQueryClient();
  const locale = currentLocale();
  const defaultValues: AdjustInput = { type: 'RESTOCK', direction: 'IN', amount: '', note: '' };
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.stockAdjustSchema, { defaultValues });
  const type = watch('type');
  const direction = watch('direction');
  const amount = Number(watch('amount')) || 0;
  const after = row.stockQty + (type === 'ADJUST' && direction === 'OUT' ? -amount : amount);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: stockKeys.all }),
      queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
    ]);
  }

  async function onSubmit(values: AdjustOutput) {
    try {
      const result = await adjustStock(row.productId, values);
      toast.success(msg('success.saved'));
      if (result?.lowStock) toast.warning(t('adjust.nowLow', { name: row.name, count: result.stockQty }));
      onDone();
      await refresh();
    } catch (error) {
      if (!(error instanceof ApiError)) return void toast.error(errorText(error, t('failed')));
      if (error.errorCode === OUT_OF_RANGE) {
        // The backend text already ends with the stock now ("(currently {0})"); add it only to our own text.
        const now = (error.data as { stockQty?: number } | null)?.stockQty;
        const own = t('adjust.outOfRange');
        setError('amount', {
          message:
            error.displayMessage ||
            (now === undefined ? own : `${own} ${t('adjust.current', { count: now })}`),
        });
        void refresh();
        return;
      }
      if (error.errorCode === PERMISSION_DENIED || error.errorCode === NOT_TRACKED) {
        toast.error(errorText(error, t('failed')));
        onDone();
        await (error.errorCode === PERMISSION_DENIED ? reloadMe() : refresh());
        return;
      }
      const fields = error.fieldErrors();
      if (fields.quantity) setError('amount', { message: fields.quantity }, { shouldFocus: true });
      if (fields.note) setError('note', { message: fields.note }, { shouldFocus: !fields.quantity });
      if (!fields.quantity && !fields.note) toast.error(errorText(error, t('failed')));
    }
  }

  return (
    <Form
      requiredNote={t('common:requiredNote')}
      onSubmit={handleSubmit(onSubmit)}
      className="mt-4 flex flex-col gap-4"
    >
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{t('adjust.type')}</legend>
        <div className="flex gap-1 rounded-control bg-muted p-1">
          {(['RESTOCK', 'ADJUST'] as const).map((v) => (
            <label key={v} className={choice(type === v)}>
              <input type="radio" value={v} className="sr-only" {...register('type')} />
              {t(`adjust.${v}`)}
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t(`adjust.${type}_hint`)}</p>
      </fieldset>
      {type === 'ADJUST' ? (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">{t('adjust.direction')}</legend>
          <div className="flex gap-1 rounded-control bg-muted p-1">
            {(['IN', 'OUT'] as const).map((v) => (
              <label key={v} className={choice(direction === v)}>
                <input type="radio" value={v} className="sr-only" {...register('direction')} />
                {t(`adjust.${v}`)}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <FormField
        required
        label={t('adjust.amount')}
        hint={t('adjust.preview', {
          before: row.stockQty.toLocaleString(locale),
          after: after.toLocaleString(locale),
        })}
        error={fieldText(m, errors.amount?.message)}
      >
        <Input inputMode="numeric" autoComplete="off" {...only.digits(register('amount'), 6)} />
      </FormField>
      <FormField
        {...(type === 'ADJUST' ? { required: true as const } : { optional: t('common:optional') })}
        label={t('adjust.note')}
        hint={type === 'ADJUST' ? t('adjust.noteHint') : undefined}
        error={fieldText(m, errors.note?.message)}
      >
        <Input autoComplete="off" maxLength={200} {...register('note')} />
      </FormField>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {t('adjust.submit')}
        </Button>
      </div>
    </Form>
  );
}
