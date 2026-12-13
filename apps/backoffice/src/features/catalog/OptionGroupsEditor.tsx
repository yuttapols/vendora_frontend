import { Button, FormField, Input, only } from '@vendora/ui';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useFieldArray, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { fieldText, useMsg } from '../../lib/messages';
import type { ProductControl, ProductInput } from './ProductFormPage';

const MAX_GROUPS = 20;
const MAX_OPTIONS = 30;

type Register = UseFormRegister<ProductInput>;
type Errors = FieldErrors<ProductInput>;

const newOption = () => ({ name: '', nameEn: '', price: '0', available: true });

/**
 * Option groups (e.g. sweetness) with their options. Saved as the whole set: existing rows keep their id,
 * rows left out are deleted, and the order here is the order customers see (design §2.3).
 */
export function OptionGroupsEditor({
  control,
  register,
  errors,
}: {
  control: ProductControl;
  register: Register;
  errors: Errors;
}) {
  const { t } = useTranslation('catalog');
  const m = useMsg();
  const groups = useFieldArray({ control, name: 'optionGroups', keyName: 'key' });
  const listError = errors.optionGroups?.root?.message ?? errors.optionGroups?.message;
  return (
    <div className="flex flex-col gap-4">
      {groups.fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('options.none')}</p>
      ) : null}
      {groups.fields.map((g, i) => {
        const e = errors.optionGroups?.[i];
        const name = (gi: number) => t('options.groupN', { n: gi + 1 });
        return (
          <fieldset key={g.key} className="flex flex-col gap-3 rounded-control border border-border p-4">
            <legend className="px-1 text-sm font-semibold">{name(i)}</legend>
            <div className="flex flex-wrap justify-end gap-1">
              <Button
                size="sm"
                variant="ghost"
                aria-label={t('options.moveUp', { name: name(i) })}
                disabled={i === 0}
                onClick={() => groups.move(i, i - 1)}
              >
                <ArrowUp aria-hidden className="size-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={t('options.moveDown', { name: name(i) })}
                disabled={i === groups.fields.length - 1}
                onClick={() => groups.move(i, i + 1)}
              >
                <ArrowDown aria-hidden className="size-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger"
                aria-label={t('options.removeGroup', { name: name(i) })}
                onClick={() => groups.remove(i)}
              >
                <Trash2 aria-hidden className="size-4" />
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField required label={t('options.groupName')} error={fieldText(m, e?.name?.message)}>
                <Input autoComplete="off" maxLength={60} {...register(`optionGroups.${i}.name`)} />
              </FormField>
              <FormField
                optional={t('common:optional')}
                label={t('options.groupNameEn')}
                error={fieldText(m, e?.nameEn?.message)}
              >
                <Input
                  autoComplete="off"
                  lang="en"
                  maxLength={60}
                  {...register(`optionGroups.${i}.nameEn`)}
                />
              </FormField>
              <FormField
                required
                label={t('options.minSelect')}
                hint={t('options.minSelectHint')}
                error={fieldText(m, e?.minSelect?.message)}
              >
                <Input inputMode="numeric" {...only.digits(register(`optionGroups.${i}.minSelect`), 2)} />
              </FormField>
              <FormField required label={t('options.maxSelect')} error={fieldText(m, e?.maxSelect?.message)}>
                <Input inputMode="numeric" {...only.digits(register(`optionGroups.${i}.maxSelect`), 2)} />
              </FormField>
            </div>
            <Options index={i} control={control} register={register} errors={errors} />
          </fieldset>
        );
      })}
      {listError ? (
        <p role="alert" className="text-xs text-danger">
          {fieldText(m, listError)}
        </p>
      ) : null}
      <div>
        <Button
          variant="secondary"
          disabled={groups.fields.length >= MAX_GROUPS}
          onClick={() =>
            groups.append({ name: '', nameEn: '', minSelect: '0', maxSelect: '1', options: [newOption()] })
          }
        >
          <Plus aria-hidden className="size-4" />
          {t('options.addGroup')}
        </Button>
      </div>
    </div>
  );
}

function Options({
  index,
  control,
  register,
  errors,
}: {
  index: number;
  control: ProductControl;
  register: Register;
  errors: Errors;
}) {
  const { t } = useTranslation('catalog');
  const m = useMsg();
  const options = useFieldArray({ control, name: `optionGroups.${index}.options`, keyName: 'key' });
  const groupErrors = errors.optionGroups?.[index]?.options;
  const listError = groupErrors?.root?.message ?? groupErrors?.message;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{t('options.options')}</p>
      <ul className="flex flex-col gap-3">
        {options.fields.map((o, j) => {
          const e = groupErrors?.[j];
          const label = t('options.optionN', { n: j + 1 });
          return (
            <li
              key={o.key}
              className="grid items-start gap-2 border-b border-dashed border-border pb-3 sm:grid-cols-[1fr_1fr_8rem_auto]"
            >
              <FormField required label={label} error={fieldText(m, e?.name?.message)}>
                <Input
                  autoComplete="off"
                  maxLength={60}
                  {...register(`optionGroups.${index}.options.${j}.name`)}
                />
              </FormField>
              <FormField
                optional={t('common:optional')}
                label={t('options.optionNameEn')}
                error={fieldText(m, e?.nameEn?.message)}
              >
                <Input
                  autoComplete="off"
                  lang="en"
                  maxLength={60}
                  {...register(`optionGroups.${index}.options.${j}.nameEn`)}
                />
              </FormField>
              <FormField required label={t('options.priceDelta')} error={fieldText(m, e?.price?.message)}>
                <Input
                  inputMode="decimal"
                  maxLength={10}
                  {...register(`optionGroups.${index}.options.${j}.price`)}
                />
              </FormField>
              <div className="flex items-center gap-2 sm:pt-7">
                <label className="inline-flex min-h-control items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    {...register(`optionGroups.${index}.options.${j}.available`)}
                  />
                  {t('options.available')}
                </label>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger"
                  aria-label={t('options.removeOption', { name: label })}
                  onClick={() => options.remove(j)}
                >
                  <Trash2 aria-hidden className="size-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {listError ? (
        <p role="alert" className="text-xs text-danger">
          {fieldText(m, listError)}
        </p>
      ) : null}
      <div>
        <Button
          size="sm"
          variant="ghost"
          disabled={options.fields.length >= MAX_OPTIONS}
          onClick={() => options.append(newOption())}
        >
          <Plus aria-hidden className="size-4" />
          {t('options.addOption')}
        </Button>
      </div>
    </div>
  );
}
