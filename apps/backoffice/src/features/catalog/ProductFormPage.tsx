import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, validation, type OptionGroup, type Product, type ProductImage } from '@vendora/api-client';
import {
  Button,
  Form,
  FormField,
  Input,
  NativeSelect,
  Notice,
  Switch,
  Textarea,
  only,
  popup,
  toast,
  useZodForm,
} from '@vendora/ui';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Controller, type Control, type FieldPath } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import type { z } from 'zod';
import { StatusPage } from '../errors/StatusPage';
import { PageHeader } from '../../layouts/PageHeader';
import { errorText, fieldText, msg, useMsg } from '../../lib/messages';
import { Pending, SettingsSection } from '../settings/SettingsLayout';
import {
  catalogKeys,
  createProduct,
  deleteProduct,
  getProduct,
  listCategories,
  putOptionGroups,
  updateProduct,
} from './api';
import { OptionGroupsEditor } from './OptionGroupsEditor';
import { ProductImageField } from './ProductImageField';
import { satangToInput } from './shared';

export type ProductInput = z.input<typeof validation.productFormSchema>;
type ProductOutput = z.output<typeof validation.productFormSchema>;
export type ProductControl = Control<ProductInput, unknown, ProductOutput>;

const CONFLICT = 'ER-000-005';
const SKU_TAKEN = 'ER-003-003';

function toGroupInput(g: OptionGroup): ProductInput['optionGroups'][number] {
  return {
    id: g.id,
    name: g.name,
    nameEn: g.nameEn ?? '',
    minSelect: String(g.minSelect),
    maxSelect: String(g.maxSelect),
    options: g.options.map((o) => ({
      id: o.id,
      name: o.name,
      nameEn: o.nameEn ?? '',
      price: satangToInput(o.priceDeltaSatang),
      available: o.available,
    })),
  };
}

function toForm(p: Product | null, categoryId: string): ProductInput {
  return {
    categoryId: p ? String(p.categoryId) : categoryId,
    name: p?.name ?? '',
    nameEn: p?.nameEn ?? '',
    sku: p?.sku ?? '',
    price: p ? satangToInput(p.priceSatang) : '',
    sortOrder: String(p?.sortOrder ?? 0),
    available: p?.available ?? true,
    description: p?.description ?? '',
    descriptionEn: p?.descriptionEn ?? '',
    trackStock: p?.trackStock ?? false,
    lowStockThreshold: String(p?.lowStockThreshold ?? 5),
    optionGroups: (p?.optionGroups ?? []).map(toGroupInput),
  };
}

/** The backend keeps a description on one line: Enter does not break it (a pasted break becomes a space). */
function noNewLine(e: KeyboardEvent<HTMLTextAreaElement>) {
  if (e.key === 'Enter') e.preventDefault();
}

/** A server field name ("groups[1].options[0].priceDeltaSatang") as the form calls it. */
export function formPath(field: string): string {
  return field
    .replace(/^groups\b/, 'optionGroups')
    .replace(/\[(\d+)\]/g, '.$1')
    .replace(/(priceSatang|priceDeltaSatang)$/, 'price');
}

/** /catalog/products/new and /catalog/products/:id (shop admin only). */
export function ProductFormPage() {
  const { t } = useTranslation('catalog');
  const params = useParams();
  const id = params.id && /^[1-9]\d{0,17}$/.test(params.id) ? Number(params.id) : null;
  const categories = useQuery({ queryKey: catalogKeys.categories, queryFn: listCategories });
  const product = useQuery({
    queryKey: catalogKeys.product(id ?? 0),
    queryFn: () => getProduct(id ?? 0),
    enabled: id !== null,
  });
  const ready = categories.data && (id === null || product.data);
  // /catalog/products/abc is no product; it must not turn into the "add" form.
  if (params.id !== undefined && id === null) return <StatusPage kind="notFound" />;
  return (
    <>
      <PageHeader
        title={id === null ? t('products.addTitle') : (product.data?.name ?? t('products.editTitle'))}
      />
      {ready ? (
        <ProductForm
          key={id ?? 'new'}
          product={id === null ? null : (product.data ?? null)}
          categories={categories.data ?? []}
          reload={async () => (await product.refetch()).data}
        />
      ) : (
        <Pending query={categories.error ? categories : product} />
      )}
    </>
  );
}

function ProductForm({
  product,
  categories,
  reload,
}: {
  product: Product | null;
  categories: { id: number; name: string }[];
  reload: () => Promise<Product | undefined>;
}) {
  const { t } = useTranslation('catalog');
  const m = useMsg();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // PATCH availability, a stock adjustment (also an order), a new picture and new options all raise the
  // version: always keep the latest one.
  const version = useRef(product?.version ?? 0);
  const firstCategory = categories[0] ? String(categories[0].id) : '';
  const [defaults] = useState(() => toForm(product, firstCategory));
  const form = useZodForm(validation.productFormSchema, { defaultValues: defaults });
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    getValues,
    formState: { errors, isSubmitting, dirtyFields },
  } = form;
  // What the form was last filled from: stock and the like change under it without a save from here.
  const [shown, setShown] = useState(product);
  const trackStock = watch('trackStock');

  function showServerErrors(error: unknown): boolean {
    if (!(error instanceof ApiError)) return false;
    if (error.errorCode === SKU_TAKEN) {
      setError('sku', { message: error.displayMessage }, { shouldFocus: true });
      return true;
    }
    const entries = Object.entries(error.fieldErrors());
    entries.forEach(([field, message], i) =>
      setError(formPath(field) as FieldPath<ProductInput>, { message }, { shouldFocus: i === 0 }),
    );
    return entries.length > 0;
  }

  async function onSubmit(values: ProductOutput) {
    const { optionGroups, ...fields } = values;
    try {
      if (!product) {
        const created = await createProduct({ ...fields, optionGroups });
        toast.success(msg('success.created'));
        await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
        navigate(created ? `/catalog/products/${created.id}` : '/catalog', { replace: true });
        return;
      }
      const { optionGroups: groupsDirty, ...rest } = dirtyFields;
      let latest: Product | undefined;
      if (Object.keys(rest).length > 0) {
        latest = await updateProduct(product.id, { ...fields, version: version.current });
        if (latest) version.current = latest.version;
      }
      if (groupsDirty) {
        latest = await putOptionGroups(product.id, version.current, optionGroups);
        if (latest) version.current = latest.version;
      }
      if (latest) {
        // The list rows have no options; keep the ones we just saved when the PUT of the product answered last.
        const saved = { ...latest, optionGroups: latest.optionGroups ?? product.optionGroups };
        queryClient.setQueryData(catalogKeys.product(product.id), saved);
        setShown(saved);
        reset(toForm(saved, firstCategory));
        await queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
      }
      toast.success(msg('success.saved'));
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === CONFLICT) {
        await rebase();
        return;
      }
      if (!showServerErrors(error)) toast.error(errorText(error, t('failed')));
    }
  }

  /**
   * 409: someone (or a stock change, which also raises the version) saved the product after it was opened.
   * Load the latest, take its version, and put the fields this user has not touched to the new values while
   * keeping what they typed; then they check and save again. Nothing is sent again on its own.
   */
  async function rebase() {
    const latest = await reload().catch(() => undefined);
    if (!latest) {
      toast.error(t('products.conflict'));
      return;
    }
    version.current = latest.version;
    setShown(latest);
    const typed = getValues();
    const touched = Object.keys(dirtyFields) as (keyof ProductInput)[];
    reset(toForm(latest, firstCategory));
    // Put back what this user changed, marked dirty against the latest values so the next save sends it.
    for (const name of touched) {
      form.setValue(name, typed[name] as never, { shouldDirty: true });
    }
    toast.warning(t('products.conflictKept'));
  }

  /** A new picture raised the version: keep it, so the next save is not refused as a conflict. */
  async function pictureSaved(image: ProductImage) {
    if (!product) return;
    version.current = image.version;
    const saved = { ...(shown ?? product), ...image };
    setShown(saved);
    queryClient.setQueryData(catalogKeys.product(product.id), saved);
    await queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
  }

  async function remove() {
    if (!product) return;
    const sure = await popup.confirm({
      title: t('products.deleteTitle', { name: product.name }),
      body: t('products.deleteBody'),
      confirmLabel: t('delete'),
      danger: true,
    });
    if (!sure) return;
    try {
      await deleteProduct(product.id);
      toast.success(msg('success.deleted'));
      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
      navigate('/catalog', { replace: true });
    } catch (error) {
      toast.error(errorText(error, t('failed')));
    }
  }

  const err = (message?: string) => fieldText(m, message);
  return (
    <Form
      requiredNote={t('common:requiredNote')}
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-8"
    >
      <SettingsSection title={t('form.main')} description={t('form.mainNote')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField required label={t('fields.name')} error={err(errors.name?.message)}>
            <Input autoComplete="off" maxLength={100} {...register('name')} />
          </FormField>
          <FormField
            optional={t('common:optional')}
            label={t('fields.nameEn')}
            hint={t('fields.nameEnHint')}
            error={err(errors.nameEn?.message)}
          >
            <Input autoComplete="off" lang="en" maxLength={100} {...register('nameEn')} />
          </FormField>
          <FormField required label={t('fields.category')} error={err(errors.categoryId?.message)}>
            {/* defaultValue too: a select can take its value before its options are there. */}
            <NativeSelect className="w-full" defaultValue={defaults.categoryId} {...register('categoryId')}>
              {categories.length === 0 ? <option value="">{t('form.noCategory')}</option> : null}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField required label={t('fields.priceBaht')} error={err(errors.price?.message)}>
            <Input inputMode="decimal" autoComplete="off" maxLength={10} {...register('price')} />
          </FormField>
          <FormField
            optional={t('common:optional')}
            label={t('fields.sku')}
            hint={t('fields.skuHint')}
            error={err(errors.sku?.message)}
          >
            <Input
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={40}
              {...register('sku')}
            />
          </FormField>
          <FormField
            required
            label={t('fields.sortOrder')}
            hint={t('fields.sortOrderHint')}
            error={err(errors.sortOrder?.message)}
          >
            <Input inputMode="numeric" autoComplete="off" {...only.digits(register('sortOrder'), 6)} />
          </FormField>
        </div>
        <ToggleRow
          control={control}
          name="available"
          title={t('fields.available')}
          hint={t('form.availableHint')}
        />
      </SettingsSection>

      <SettingsSection title={t('form.details')} description={t('form.detailsNote')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            optional={t('common:optional')}
            label={t('fields.description')}
            hint={t('fields.descriptionHint')}
            error={err(errors.description?.message)}
          >
            <Textarea maxLength={500} onKeyDown={noNewLine} {...register('description')} />
          </FormField>
          <FormField
            optional={t('common:optional')}
            label={t('fields.descriptionEn')}
            error={err(errors.descriptionEn?.message)}
          >
            <Textarea lang="en" maxLength={500} onKeyDown={noNewLine} {...register('descriptionEn')} />
          </FormField>
        </div>
      </SettingsSection>

      <SettingsSection title={t('image.title')} description={t('image.note')}>
        <ProductImageField
          productId={product?.id ?? null}
          imageUrl={shown?.imageUrl}
          onUploaded={(image) => void pictureSaved(image)}
        />
      </SettingsSection>

      <SettingsSection title={t('form.stock')} description={t('form.stockNote')}>
        <div className="flex flex-col gap-4">
          <ToggleRow
            control={control}
            name="trackStock"
            title={t('fields.trackStock')}
            hint={t('form.trackStockHint')}
          />
          {trackStock ? (
            <>
              <FormField
                required
                label={t('fields.lowStockThreshold')}
                hint={t('fields.lowStockThresholdHint')}
                error={err(errors.lowStockThreshold?.message)}
                className="sm:max-w-xs"
              >
                <Input
                  inputMode="numeric"
                  autoComplete="off"
                  {...only.digits(register('lowStockThreshold'), 6)}
                />
              </FormField>
              {shown && !shown.trackStock ? (
                <Notice tone="warning" title={t('form.retrackTitle')}>
                  {t('form.retrackBody', { count: shown.stockQty })}
                </Notice>
              ) : null}
              {shown?.trackStock ? (
                <p className="text-sm">
                  {t('form.currentStock', { count: shown.stockQty })}{' '}
                  <Link to="/stock" className="font-medium text-primary-readable hover:underline">
                    {t('form.goToStock')}
                  </Link>
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </SettingsSection>

      <SettingsSection title={t('options.title')} description={t('options.note')}>
        <OptionGroupsEditor control={control} register={register} errors={errors} />
      </SettingsSection>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-6">
        {product ? (
          <Button variant="ghost" className="mr-auto text-danger" onClick={() => void remove()}>
            {t('products.delete')}
          </Button>
        ) : null}
        <Button asChild variant="ghost">
          <Link to="/catalog">{t('cancel')}</Link>
        </Button>
        <Button type="submit" disabled={isSubmitting || categories.length === 0}>
          {product ? t('save') : t('products.create')}
        </Button>
      </div>
    </Form>
  );
}

function ToggleRow({
  control,
  name,
  title,
  hint,
}: {
  control: ProductControl;
  name: 'available' | 'trackStock';
  title: string;
  hint: string;
}) {
  return (
    <div className="mt-2 flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Switch aria-label={title} checked={field.value} onCheckedChange={field.onChange} />
        )}
      />
    </div>
  );
}
