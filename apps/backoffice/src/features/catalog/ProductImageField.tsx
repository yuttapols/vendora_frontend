import { useMutation } from '@tanstack/react-query';
import { safeHttpUrl, validation, type ProductImage } from '@vendora/api-client';
import { buttonVariants, cn, toast } from '@vendora/ui';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorText, msg, useMsg } from '../../lib/messages';
import { uploadProductImage } from './api';
import { Thumb } from './shared';

/**
 * The product picture: sent as soon as a file is picked (JPEG/PNG/WebP, ≤ 5 MB, checked here first; the
 * backend checks the bytes again). Errors stay next to the picture. Only a saved product can have one.
 */
export function ProductImageField({
  productId,
  imageUrl,
  onUploaded,
}: {
  productId: number | null;
  imageUrl?: string | null;
  onUploaded: (image: ProductImage) => void;
}) {
  const { t } = useTranslation('catalog');
  const m = useMsg();
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const upload = useMutation({
    mutationFn: (file: File) => uploadProductImage(productId ?? 0, file),
    onSuccess: (image) => {
      if (image) onUploaded(image);
      toast.success(msg('success.saved'));
    },
  });

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  function onPick(file: File | undefined) {
    if (!file || productId === null) return;
    upload.reset();
    const refused = validation.productImageProblem(file);
    setProblem(refused);
    if (refused) return;
    setPreview(URL.createObjectURL(file));
    upload.mutate(file, { onSettled: () => setPreview(null) });
  }

  const error = problem ? m(problem) : upload.error ? errorText(upload.error, t('failed')) : null;
  const shown = preview ?? (imageUrl ? safeHttpUrl(imageUrl) : null);
  const disabled = productId === null || upload.isPending;
  return (
    <div className="flex flex-wrap items-center gap-4">
      {shown ? (
        <img
          src={shown}
          alt={t('image.alt')}
          className={cn('h-24 w-32 shrink-0 rounded-md object-cover', upload.isPending && 'opacity-50')}
        />
      ) : (
        <Thumb url={null} className="h-24 w-32" />
      )}
      <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-2">
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled}
          className="peer sr-only"
          onChange={(e) => {
            onPick(e.target.files?.[0]);
            e.target.value = ''; // the same file again after an error must fire once more
          }}
        />
        <label
          htmlFor={id}
          className={cn(
            buttonVariants({ variant: 'secondary' }),
            'cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
          )}
        >
          {t('image.upload')}
        </label>
        {productId === null ? (
          <p className="text-xs text-muted-foreground">{t('image.afterCreate')}</p>
        ) : null}
        {upload.isPending ? (
          <p role="status" className="text-xs">
            {t('image.uploading')}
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
