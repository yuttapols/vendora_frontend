import { safeHttpUrl } from '@vendora/api-client';
import { buttonVariants, cn } from '@vendora/ui';
import { ImageUp } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorText, useMsg } from '../../../lib/messages';
import { uploadLogo } from '../api';
import { settingsKeys, useLogo } from '../queries';
import { checkLogoFile } from '../schema';
import { useSave } from '../useSave';

/** Shows the shop logo and replaces it as soon as a file is picked (JPEG/PNG/WEBP, ≤ 2 MB). */
export function LogoUploader() {
  const { t } = useTranslation(['settings', 'auth']);
  const msg = useMsg();
  const id = useId();
  const { data } = useLogo();
  const save = useSave(uploadLogo, settingsKeys.logo, undefined, { inlineError: true });
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  function onPick(file: File | undefined) {
    if (!file) return;
    save.reset();
    const refused = checkLogoFile(file);
    setProblem(refused);
    if (refused) return;
    setPreview(URL.createObjectURL(file));
    // Success waits for the refetch, so the saved logo replaces the preview without a flash of the old one.
    save.mutate(file, { onSettled: () => setPreview(null) });
  }

  const error = problem ? msg(problem) : save.error ? errorText(save.error, t('auth:networkError')) : null;
  const shown = preview ?? (data?.logoUrl ? safeHttpUrl(data.logoUrl) : null);
  return (
    <div className="flex flex-wrap items-center gap-5">
      {shown ? (
        <img
          src={shown}
          alt={t('logo.alt')}
          className={cn('size-20 rounded-full object-cover', save.isPending && 'opacity-50')}
        />
      ) : (
        <span className="grid size-20 place-items-center rounded-full bg-muted text-muted-foreground">
          <ImageUp aria-hidden className="size-8" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-2">
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={save.isPending}
          className="peer sr-only"
          onChange={(e) => {
            onPick(e.target.files?.[0]);
            e.target.value = ''; // picking the same file again after an error must fire once more
          }}
        />
        <label
          htmlFor={id}
          className={cn(
            buttonVariants({ variant: 'secondary' }),
            'cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-50',
          )}
        >
          {t('logo.choose')}
        </label>
        <p className="text-xs text-muted-foreground">{t('logo.rules')}</p>
        {save.isPending ? (
          <p role="status" className="text-xs">
            {t('logo.uploading')}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
