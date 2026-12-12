import { ImageUp } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMsg } from '../../../lib/messages';
import { checkLogoFile } from '../schema';

/**
 * Picks and pre-checks a logo (JPEG/PNG/WEBP, ≤ 2 MB). `onUpload` is absent until the backend logo
 * endpoint exists (VDR-120 waits on the storage decision); the picker then only previews.
 */
export function LogoUploader({
  currentUrl,
  onUpload,
}: {
  currentUrl?: string;
  onUpload?: (file: File) => Promise<void>;
}) {
  const { t } = useTranslation('settings');
  const msg = useMsg();
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function onPick(file: File | undefined) {
    if (!file) return;
    const problem = checkLogoFile(file);
    setError(problem ? msg(problem) : null);
    if (problem) return;
    setPreview(URL.createObjectURL(file));
    if (onUpload) await onUpload(file);
  }

  const shown = preview ?? currentUrl;
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-border p-6 text-center">
      {shown ? (
        <img src={shown} alt={t('logo.alt')} className="size-24 rounded-full object-cover" />
      ) : (
        <span className="grid size-24 place-items-center rounded-full bg-muted text-muted-foreground">
          <ImageUp aria-hidden className="size-8" />
        </span>
      )}
      <label htmlFor={id} className="cursor-pointer text-sm font-medium text-primary hover:underline">
        {t('logo.choose')}
      </label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => void onPick(e.target.files?.[0])}
      />
      <p className="text-xs text-muted-foreground">{t('logo.rules')}</p>
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
      {!onUpload ? <p className="text-xs text-warning">{t('logo.unavailable')}</p> : null}
    </div>
  );
}
