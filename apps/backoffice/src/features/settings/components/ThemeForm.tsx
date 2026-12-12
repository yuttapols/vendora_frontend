import { Button, buildPalette, cn, ColorPicker, PRESETS, type ThemePresetName } from '@vendora/ui';
import { Check } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Theme } from '../schema';
import { StorefrontPreview } from './StorefrontPreview';

const PRESET_NAMES = Object.keys(PRESETS) as ThemePresetName[];
const asPreset = (v: string | undefined): ThemePresetName =>
  v && (PRESET_NAMES as string[]).includes(v) ? (v as ThemePresetName) : 'vendora';

/** Saves what the owner picked; the readable shade is recomputed by buildPalette whenever it is shown. */
export function ThemeForm({
  initial,
  shopName,
  onSave,
  submitLabel,
  extraActions,
  saving,
}: {
  initial: Theme;
  shopName: string;
  onSave: (theme: Theme) => void;
  submitLabel?: string;
  extraActions?: ReactNode;
  saving?: boolean;
}) {
  const { t } = useTranslation('settings');
  const [preset, setPreset] = useState<ThemePresetName>(asPreset(initial.preset));
  const [primaryHex, setPrimaryHex] = useState<string | undefined>(initial.primaryHex ?? undefined);
  const palette = useMemo(() => buildPalette({ preset, primaryHex }), [preset, primaryHex]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="flex flex-col gap-6">
        <section>
          <h3 className="mb-3 font-medium">{t('theme.presets')}</h3>
          <div
            role="radiogroup"
            aria-label={t('theme.presets')}
            className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3"
          >
            {PRESET_NAMES.map((name) => {
              const selected = preset === name && !primaryHex;
              return (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setPreset(name);
                    setPrimaryHex(undefined);
                  }}
                  className={cn(
                    'flex min-h-11 items-center gap-2 rounded-card border p-3 text-left text-sm font-medium transition-colors',
                    selected ? 'border-primary ring-2 ring-ring' : 'border-border hover:bg-muted',
                  )}
                >
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-full"
                    style={{ background: PRESETS[name].primary }}
                  >
                    {selected ? <Check aria-hidden className="size-4 text-white" /> : null}
                  </span>
                  {t(`theme.preset.${name}`)}
                </button>
              );
            })}
          </div>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">{t('theme.custom')}</h3>
          <ColorPicker
            label={t('theme.hex')}
            value={primaryHex ?? palette.primary}
            onChange={setPrimaryHex}
            notice={palette.adjusted ? t('theme.adjusted') : undefined}
          />
          {primaryHex ? (
            <Button variant="ghost" size="sm" className="self-start" onClick={() => setPrimaryHex(undefined)}>
              {t('theme.usePreset')}
            </Button>
          ) : null}
        </section>
        <div className="flex flex-wrap justify-end gap-2">
          {extraActions}
          <Button disabled={saving} onClick={() => onSave(primaryHex ? { preset, primaryHex } : { preset })}>
            {submitLabel ?? t('save')}
          </Button>
        </div>
      </div>
      <div className="flex flex-col items-center gap-4">
        <p className="text-sm text-muted-foreground">{t('preview.title')}</p>
        <div className="flex flex-col items-center gap-6 min-[110rem]:flex-row min-[110rem]:items-start">
          <StorefrontPreview palette={palette} shopName={shopName} size="phone" />
          <div className="hidden xl:block">
            <StorefrontPreview palette={palette} shopName={shopName} size="tablet" />
          </div>
        </div>
      </div>
    </div>
  );
}
