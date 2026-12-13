import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, validation, type Category } from '@vendora/api-client';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Form,
  FormField,
  Input,
  StatusPill,
  Switch,
  popup,
  toast,
  useZodForm,
} from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { listState } from '../../app/list-state';
import { RefreshFailed } from '../../app/RefreshFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { errorText, fieldText, msg, useMsg } from '../../lib/messages';
import {
  catalogKeys,
  createCategory,
  deleteCategory,
  listCategories,
  reorderCategories,
  updateCategory,
} from './api';
import { useIsShopAdmin } from './shared';

type CategoryInput = z.input<typeof validation.categorySchema>;
type CategoryForm = z.output<typeof validation.categorySchema>;
const NAME_TAKEN = 'ER-003-002';

/** Categories in the order customers see them: move up/down, switch on/off, delete only when empty. */
export function CategoriesPage() {
  const { t } = useTranslation('catalog');
  const isAdmin = useIsShopAdmin();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: catalogKeys.categories, queryFn: listCategories });
  const rows = query.data ?? [];
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: catalogKeys.all });

  const reorder = useMutation({
    mutationFn: (ids: number[]) => reorderCategories(ids),
    onSuccess: (list) => queryClient.setQueryData(catalogKeys.categories, list),
    onError: (error) => {
      toast.error(errorText(error, t('failed')));
      void refresh();
    },
  });
  const toggle = useMutation({
    mutationFn: (c: Category) =>
      updateCategory(c.id, { name: c.name, nameEn: c.nameEn ?? null, active: !c.active }),
    onSuccess: async () => {
      toast.success(msg('success.saved'));
      await refresh();
    },
    onError: (error) => toast.error(errorText(error, t('failed'))),
  });

  function move(index: number, by: -1 | 1) {
    const ids = rows.map((c) => c.id);
    const other = ids[index + by];
    const self = ids[index];
    if (other === undefined || self === undefined) return;
    ids[index] = other;
    ids[index + by] = self;
    reorder.mutate(ids);
  }

  async function remove(c: Category) {
    const sure = await popup.confirm({
      title: t('categories.deleteTitle', { name: c.name }),
      body: t('categories.deleteBody'),
      confirmLabel: t('delete'),
      danger: true,
    });
    if (!sure) return;
    try {
      await deleteCategory(c.id);
      toast.success(msg('success.deleted'));
      await refresh();
    } catch (error) {
      toast.error(errorText(error, t('failed')));
    }
  }

  const busy = reorder.isPending || toggle.isPending;
  return (
    <>
      <PageHeader
        actions={
          isAdmin ? (
            <Button onClick={() => setEditing('new')}>
              <Plus aria-hidden className="size-4" />
              {t('categories.add')}
            </Button>
          ) : null
        }
      />
      <RefreshFailed query={query} />
      <DataTableCard
        className="h-auto"
        {...listState(query, t)}
        title={t('categories.listLabel')}
        subtitle={query.data ? t('categories.total', { count: rows.length }) : undefined}
        rows={rows}
        rowKey={(c) => c.id}
        empty={{
          title: t('categories.empty'),
          action: isAdmin ? (
            <Button onClick={() => setEditing('new')}>{t('categories.addFirst')}</Button>
          ) : undefined,
        }}
        columns={[
          {
            key: 'name',
            header: t('fields.name'),
            mobile: 'title',
            cell: (c) => (
              <div className="min-w-0">
                <p className="font-semibold break-words text-foreground">{c.name}</p>
                {c.nameEn ? <p className="text-xs break-words text-muted-foreground">{c.nameEn}</p> : null}
              </div>
            ),
          },
          {
            key: 'count',
            header: t('categories.itemCount'),
            cell: (c) => <Badge>{t('categories.items', { count: c.itemCount })}</Badge>,
          },
          {
            key: 'active',
            header: t('categories.shown'),
            mobile: 'aside',
            cell: (c) =>
              isAdmin ? (
                <Switch
                  aria-label={t('categories.shownOf', { name: c.name })}
                  checked={c.active}
                  disabled={busy}
                  onCheckedChange={() => toggle.mutate(c)}
                />
              ) : (
                <StatusPill tone={c.active ? 'success' : 'neutral'}>
                  {c.active ? t('categories.on') : t('categories.off')}
                </StatusPill>
              ),
          },
          ...(isAdmin
            ? [
                {
                  key: 'actions',
                  header: <span className="lg:sr-only">{t('fields.actions')}</span>,
                  align: 'right' as const,
                  cell: (c: Category) => {
                    const index = rows.indexOf(c);
                    return (
                      <div className="flex flex-wrap items-center gap-1 lg:justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={t('categories.moveUp', { name: c.name })}
                          disabled={busy || index === 0}
                          onClick={() => move(index, -1)}
                        >
                          <ArrowUp aria-hidden className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={t('categories.moveDown', { name: c.name })}
                          disabled={busy || index === rows.length - 1}
                          onClick={() => move(index, 1)}
                        >
                          <ArrowDown aria-hidden className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={t('categories.editOf', { name: c.name })}
                          onClick={() => setEditing(c)}
                        >
                          <Pencil aria-hidden className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-danger"
                          aria-label={t('categories.deleteOf', { name: c.name })}
                          title={c.itemCount > 0 ? t('categories.notEmpty') : undefined}
                          disabled={c.itemCount > 0}
                          onClick={() => void remove(c)}
                        >
                          <Trash2 aria-hidden className="size-4" />
                        </Button>
                      </div>
                    );
                  },
                },
              ]
            : []),
        ]}
      />
      {isAdmin ? (
        <CategoryDialog
          category={editing === 'new' ? null : editing}
          open={editing !== null}
          onOpenChange={(open) => !open && setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void refresh();
          }}
        />
      ) : null}
    </>
  );
}

function CategoryDialog({
  category,
  open,
  onOpenChange,
  onSaved,
}: {
  category: Category | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation('catalog');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{category ? t('categories.editTitle') : t('categories.addTitle')}</DialogTitle>
        {/* A new key per category, so the fields start from the one being edited. */}
        <CategoryFormBody
          key={category?.id ?? 'new'}
          category={category}
          onCancel={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      </DialogContent>
    </Dialog>
  );
}

function CategoryFormBody({
  category,
  onCancel,
  onSaved,
}: {
  category: Category | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation('catalog');
  const m = useMsg();
  const defaultValues: CategoryInput = {
    name: category?.name ?? '',
    nameEn: category?.nameEn ?? '',
    active: category?.active ?? true,
  };
  const {
    register,
    control,
    handleSubmit,
    showErrors,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.categorySchema, { defaultValues });

  async function onSubmit(values: CategoryForm) {
    try {
      if (category) await updateCategory(category.id, values);
      else await createCategory(values);
      toast.success(msg(category ? 'success.saved' : 'success.created'));
      onSaved();
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === NAME_TAKEN) {
        return void showErrors({ name: error.displayMessage });
      }
      if (!showErrors(error instanceof ApiError ? error.fieldErrors() : {}))
        toast.error(errorText(error, t('failed')));
    }
  }

  return (
    <Form
      requiredNote={t('common:requiredNote')}
      onSubmit={handleSubmit(onSubmit)}
      className="mt-4 flex flex-col gap-4"
    >
      <FormField required label={t('fields.name')} error={fieldText(m, errors.name?.message)}>
        <Input autoComplete="off" maxLength={60} {...register('name')} />
      </FormField>
      <FormField
        optional={t('common:optional')}
        label={t('fields.nameEn')}
        hint={t('fields.nameEnHint')}
        error={fieldText(m, errors.nameEn?.message)}
      >
        <Input autoComplete="off" lang="en" maxLength={60} {...register('nameEn')} />
      </FormField>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t('categories.shown')}</p>
          <p className="text-xs text-muted-foreground">{t('categories.shownHint')}</p>
        </div>
        <Controller
          control={control}
          name="active"
          render={({ field }) => (
            <Switch
              aria-label={t('categories.shown')}
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {t('save')}
        </Button>
      </div>
    </Form>
  );
}
