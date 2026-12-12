import { useEffect, useId, useState, type ReactNode } from 'react';
import { cn } from '../cn';

const HEX = /^#[0-9A-Fa-f]{6}$/;

export interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  /** Shown when the theme engine darkened the colour, e.g. t('theme.adjusted'). */
  notice?: ReactNode;
  className?: string;
}

/** Hex text box plus native swatch; onChange fires only with a complete #RRGGBB value. */
export function ColorPicker({ label, value, onChange, notice, className }: ColorPickerProps) {
  const id = useId();
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);

  const emit = (next: string) => {
    setText(next);
    if (HEX.test(next)) {
      onChange(next.toUpperCase());
    }
  };

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-hidden="true"
          tabIndex={-1}
          value={HEX.test(text) ? text : value}
          onChange={(e) => emit(e.target.value)}
          className="size-11 cursor-pointer rounded-lg border border-border bg-surface p-1"
        />
        <input
          id={id}
          type="text"
          aria-label={label}
          inputMode="text"
          maxLength={7}
          spellCheck={false}
          value={text}
          onChange={(e) => emit(e.target.value.trim())}
          aria-invalid={HEX.test(text) ? undefined : true}
          className="min-h-11 w-32 rounded-lg border border-border bg-surface px-3 font-mono text-base uppercase text-foreground aria-invalid:border-danger"
        />
      </div>
      {notice ? <p className="text-xs text-warning">{notice}</p> : null}
    </div>
  );
}
