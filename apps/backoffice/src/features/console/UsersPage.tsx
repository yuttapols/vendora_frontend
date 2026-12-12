import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, validation } from '@vendora/api-client';
import { formatDate } from '@vendora/i18n';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Form,
  FormField,
  Identity,
  only,
  useZodForm,
  Input,
  popup,
  toast,
} from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { PageHeader } from '../../layouts/PageHeader';
import { useAuth } from '../../lib/auth-store';
import { currentLocale } from '../../lib/i18n';
import { errorText, fieldText, msg, useMsg } from '../../lib/messages';
import { Pending } from '../settings/SettingsLayout';
import { consoleKeys, createAdmin, listAdmins, setAdminStatus, type AdminUser } from './api';
import { PLATFORM_TZ, UserStatusBadge } from './shared';

export function UsersPage() {
  const { t } = useTranslation('console');
  const queryClient = useQueryClient();
  const myId = useAuth((s) => s.me?.user?.id);
  const locale = currentLocale();
  const [inviting, setInviting] = useState(false);
  const query = useQuery({ queryKey: consoleKeys.users, queryFn: listAdmins });
  const { data } = query;
  const reload = () => queryClient.invalidateQueries({ queryKey: consoleKeys.users });
  const change = useMutation({
    mutationFn: (v: { id: number; status: 'ACTIVE' | 'DISABLED' }) => setAdminStatus(v.id, v.status),
    onSuccess: async () => {
      toast.success(msg('success.staff.updated'));
      await reload();
    },
    onError: (e) => toast.error(errorText(e, t('failed'))),
  });

  async function disable(user: AdminUser) {
    const sure = await popup.confirm({
      title: t('users.disableTitle', { name: user.fullName ?? '' }),
      body: t('users.disableBody'),
      confirmLabel: t('users.disableConfirm'),
      danger: true,
    });
    if (sure && user.id) change.mutate({ id: user.id, status: 'DISABLED' });
  }

  return (
    <>
      <PageHeader
        actions={
          <Button onClick={() => setInviting(true)}>
            <UserPlus aria-hidden className="size-4" />
            {t('users.invite')}
          </Button>
        }
      />
      {data ? (
        <DataTableCard
          className="h-auto"
          title={t('users.listLabel')}
          subtitle={t('users.total', { count: data.length })}
          rows={data}
          rowKey={(u) => u.id ?? 0}
          columns={[
            {
              key: 'fullName',
              header: t('users.fullName'),
              mobile: 'title',
              cell: (u) => <Identity name={u.fullName || u.email || ''} note={u.email} />,
            },
            {
              key: 'status',
              header: t('users.status'),
              mobile: 'aside',
              cell: (u) => <UserStatusBadge status={u.status} />,
            },
            {
              key: 'lastLogin',
              header: t('users.lastLogin'),
              cell: (u) =>
                u.lastLoginAt ? formatDate(u.lastLoginAt, locale, PLATFORM_TZ) : t('users.never'),
            },
            {
              key: 'actions',
              header: <span className="lg:sr-only">{t('users.actions')}</span>,
              align: 'right',
              cell: (u) =>
                u.id === myId ? (
                  <Badge>{t('users.you')}</Badge>
                ) : u.status === 'DISABLED' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={change.isPending}
                    onClick={() => change.mutate({ id: u.id ?? 0, status: 'ACTIVE' })}
                  >
                    {t('users.enable')}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="text-danger"
                    disabled={change.isPending}
                    onClick={() => void disable(u)}
                  >
                    {t('users.disable')}
                  </Button>
                ),
            },
          ]}
        />
      ) : (
        <Pending query={query} />
      )}

      <InviteAdminDialog open={inviting} onOpenChange={setInviting} onInvited={() => void reload()} />
    </>
  );
}

type InviteForm = z.output<typeof validation.createSuperAdminSchema>;

function InviteAdminDialog({
  open,
  onOpenChange,
  onInvited,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvited: () => void;
}) {
  const { t } = useTranslation('console');
  const m = useMsg();
  const {
    register,
    handleSubmit,
    reset,
    showErrors,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.createSuperAdminSchema, {
    open,
    defaultValues: { fullName: '', email: '' },
  });

  async function onSubmit(values: InviteForm) {
    try {
      await createAdmin(values);
      toast.success(msg('success.staff.invited'));
      reset();
      onInvited();
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === 'ER-001-010') {
        return void showErrors({ email: error.displayMessage });
      }
      if (!showErrors(error instanceof ApiError ? error.fieldErrors() : {}))
        toast.error(errorText(error, t('failed')));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('users.inviteTitle')}</DialogTitle>
        <DialogDescription>{t('users.inviteDescription')}</DialogDescription>
        <Form
          requiredNote={t('common:requiredNote')}
          onSubmit={handleSubmit(onSubmit)}
          className="mt-4 flex flex-col gap-4"
        >
          <FormField required label={t('users.fullName')} error={fieldText(m, errors.fullName?.message)}>
            <Input autoComplete="off" {...only.letters(register('fullName'), 120)} />
          </FormField>
          <FormField required label={t('users.email')} error={fieldText(m, errors.email?.message)}>
            <Input
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              {...only.email(register('email'), 254)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {t('users.submit')}
            </Button>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
