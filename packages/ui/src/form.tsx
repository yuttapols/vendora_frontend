import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import type {
  ChangeEvent,
  ChangeEventHandler,
  ComponentProps,
  FocusEvent,
  FocusEventHandler,
  ReactNode,
} from 'react';
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type Resolver,
  type UseFormRegisterReturn,
} from 'react-hook-form';
import type { z } from 'zod';
import { RequiredMark } from './components/form-field';

/**
 * The one way to make a form (eslint refuses useForm elsewhere): a field is checked when the person leaves
 * it, then on every key while they correct it, and a failed submit goes to the first wrong field.
 * List defaultValues in the order the fields appear on the page. A form in a dialog passes `open`: closing it
 * (the Cancel button takes the focus away too) forgets the errors but not what was typed.
 */
export function useZodForm<In extends FieldValues, Out extends FieldValues>(
  schema: z.ZodType<Out, In>,
  { defaultValues, open = true }: { defaultValues: In; open?: boolean },
) {
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(schema as never) as unknown as Resolver<In, unknown, Out>,
    defaultValues: defaultValues as DefaultValues<In>,
    mode: 'onTouched',
  });

  const { reset } = form;
  useEffect(() => {
    if (!open) reset(undefined, { keepValues: true });
  }, [open, reset]);

  /** Puts the server's messages under their fields; false when none of them belongs to this form. */
  function showErrors(
    messages: Partial<Record<keyof In & string, string>> | Record<string, string>,
  ): boolean {
    const given = messages as Record<string, string | undefined>;
    const names = Object.keys(defaultValues).filter((name) => given[name]) as Path<In>[];
    names.forEach((name, i) => form.setError(name, { message: given[name] }, { shouldFocus: i === 0 }));
    return names.length > 0;
  }

  return { ...form, showErrors };
}

export interface FormProps extends ComponentProps<'form'> {
  /** What the star means, e.g. t('requiredNote'). */
  requiredNote: ReactNode;
}

export function Form({ requiredNote, children, ...props }: FormProps) {
  return (
    // method=post: before JavaScript has loaded a GET would put a password in the URL.
    // eslint-disable-next-line no-restricted-syntax -- the one place a form is made
    <form noValidate method="post" {...props}>
      <p className="text-xs text-muted-foreground">
        <RequiredMark /> {requiredNote}
      </p>
      {children}
    </form>
  );
}

type FilteredField = Omit<UseFormRegisterReturn, 'onChange' | 'onBlur'> & {
  onChange: ChangeEventHandler<HTMLInputElement>;
  onBlur: FocusEventHandler<HTMLInputElement>;
};

const asciiDigits = (v: string) => v.replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50));

/**
 * Keeps wrong characters out while typing or pasting. `max` cuts after cleaning; an input's own maxLength
 * would cut "081-234-5678" first and lose its last digits.
 */
const filter =
  (clean: (value: string) => string, finish = (value: string) => value) =>
  (field: UseFormRegisterReturn, max: number): FilteredField => {
    const tidy = (input: HTMLInputElement, rule: (value: string) => string) => {
      const { value } = input;
      const next = rule(value).slice(0, max);
      if (next === value) return;
      const caret = input.selectionStart; // null for type=email
      input.value = next;
      if (caret !== null) {
        const at = Math.min(rule(value.slice(0, caret)).length, next.length);
        input.setSelectionRange(at, at);
      }
    };
    return {
      ...field,
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        // A phone keyboard is still building this word; changing it now would garble it.
        if (!(e.nativeEvent as InputEvent).isComposing) tidy(e.target, clean);
        return field.onChange(e);
      },
      onBlur: (e: FocusEvent<HTMLInputElement>) => {
        tidy(e.target, (v) => finish(clean(v)));
        return field.onBlur(e);
      },
    };
  };

export const only = {
  digits: filter((v) => asciiDigits(v).replace(/\D/g, '')),
  phone: filter((v) =>
    asciiDigits(v)
      .replace(/^\s*\+66/, '0')
      .replace(/\D/g, ''),
  ),
  letters: filter((v) => v.replace(/[^\p{L}\p{M}\s.'’-]/gu, '')),
  slug: filter(
    (v) =>
      v
        .toLowerCase()
        .replace(/[\s_]+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .replace(/^-+/, ''),
    (v) => v.replace(/-+$/, ''), // only on leaving: "my-" is halfway to "my-shop"
  ),
  /** Also for a "phone or email" box. */
  email: filter((v) => asciiDigits(v).replace(/[^\x21-\x7e]/g, '')),
};
