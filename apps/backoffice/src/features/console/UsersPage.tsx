import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, validation } from '@vendora/api-client';
import { formatDate } from '@vendora/i18n';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  FormField,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
} from '@vendora/ui';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { useAuth } from '../../lib/auth-store';
import { currentLocale } from '../../lib/i18n';
import { errorText, fieldText, msg, useMsg } from '../../lib/messages';
import { Loading } from '../settings/SettingsLayout';
import { consoleKeys, createAdmin, listAdmins, setAdminStatus, type AdminUser } from './api';
import { PLATFORM_TZ, UserStatusBadge } from './shared';

export function UsersPage() {
  const { t } = useTranslation('console');
  const queryClient = useQueryClient();
  const myId = useAuth((s) => s.me?.user?.id);
  const locale = currentLocale();
  const [inviting, setInviting] = useState(false);
  const [disabling, setDisabling] = useState<AdminUser | null>(null);
  const { data, error } = useQuery({ queryKey: consoleKeys.users, queryFn: listAdmins });
  const reload = () => queryClient.invalidateQueries({ queryKey: consoleKeys.users });
  const change = useMutation({
    mutationFn: (v: { id: number; status: 'ACTIVE' | 'DISABLED' }) => setAdminStatus(v.id, v.status),
    onSuccess: async () => {
      toast.success(msg('success.staff.updated'));
      await reload();
    },
    onError: (e) => toast.error(errorText(e, t('failed'))),
    onSettled: () => setDisabling(null),
  });

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <Button className="self-end" onClick={() => setInviting(true)}>
        <UserPlus aria-hidden className="size-4" />
        {t('users.invite')}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {errorText(error, t('failed'))}
        </p>
      ) : !data ? (
        <Loading />
      ) : (
        <Card className="overflow-hidden p-0">
          <Table aria-label={t('users.listLabel')} className="min-w-[640px]">
            <TableHeader>
              <TableRow>
                <TableHead>{t('users.fullName')}</TableHead>
                <TableHead>{t('users.email')}</TableHead>
                <TableHead>{t('users.status')}</TableHead>
                <TableHead>{t('users.lastLogin')}</TableHead>
                <TableHead>
                  <span className="sr-only">{t('users.actions')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.fullName}</TableCell>
                  <TableCell className="break-all">{u.email}</TableCell>
                  <TableCell>
                    <UserStatusBadge status={u.status} />
                  </TableCell>
                  <TableCell>
                    {u.lastLoginAt ? formatDate(u.lastLoginAt, locale, PLATFORM_TZ) : t('users.never')}
                  </TableCell>
                  <TableCell>
                    {u.id === myId ? (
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
                        variant="ghost"
                        className="text-danger"
                        onClick={() => setDisabling(u)}
                      >
                        {t('users.disable')}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <InviteAdminDialog open={inviting} onOpenChange={setInviting} onInvited={() => void reload()} />
      <Dialog open={disabling !== null} onOpenChange={(open) => (open ? null : setDisabling(null))}>
        <DialogContent>
          <DialogTitle>{t('users.disableTitle', { name: disabling?.fullName ?? '' })}</DialogTitle>
          <DialogDescription>{t('users.disableBody')}</DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDisabling(null)}>
              {t('cancel')}
            </Button>
            <Button
              variant="danger"
              disabled={change.isPending}
              onClick={() => disabling?.id && change.mutate({ id: disabling.id, status: 'DISABLED' })}
            >
              {t('users.disableConfirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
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
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof validation.createSuperAdminSchema>, unknown, InviteForm>({
    resolver: zodResolver(validation.createSuperAdminSchema),
    defaultValues: { email: '', fullName: '' },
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
        return setError('email', { message: error.displayMessage });
      }
      const { email, fullName } = error instanceof ApiError ? error.fieldErrors() : {};
      if (email) setError('email', { message: email });
      if (fullName) setError('fullName', { message: fullName });
      if (!email && !fullName) toast.error(errorText(error, t('failed')));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('users.inviteTitle')}</DialogTitle>
        <DialogDescription>{t('users.inviteDescription')}</DialogDescription>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-4">
          <FormField label={t('users.fullName')} error={fieldText(m, errors.fullName?.message)}>
            <Input maxLength={120} autoComplete="off" {...register('fullName')} />
          </FormField>
          <FormField label={t('users.email')} error={fieldText(m, errors.email?.message)}>
            <Input
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              {...register('email')}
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
        </form>
      </DialogContent>
    </Dialog>
  );
}
