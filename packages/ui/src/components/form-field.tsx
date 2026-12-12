import { Children, cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { cn } from '../cn';
import { Label } from './label';

interface ControlProps {
  id?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
  'aria-describedby'?: string;
}

/** Every field says which of the two it is; a form that forgets does not compile. */
type Need =
  | { required: true; optional?: never }
  /** The translated words shown after the label, e.g. t('optional'). */
  | { required?: never; optional: ReactNode };

export type FormFieldProps = Need & {
  label: ReactNode;
  /** Already translated message, e.g. msg(issue.message) or a fieldErrors entry from the API. */
  error?: string | null;
  /** Gives way to the error. */
  hint?: ReactNode;
  /** Stays next to the error, e.g. the password checklist. */
  details?: ReactNode;
  className?: string;
  children: ReactElement<ControlProps>;
};

/** The star of a required field. Screen readers get aria-required instead. */
export function RequiredMark() {
  return (
    <span aria-hidden className="text-sm font-medium text-danger">
      *
    </span>
  );
}

/** Wires label, hint and error to the single control inside, so screen readers announce the error. */
export function FormField({
  label,
  required,
  optional,
  error,
  hint,
  details,
  className,
  children,
}: FormFieldProps) {
  const id = useId();
  const noteId = error || hint ? `${id}-note` : undefined;
  const detailsId = details ? `${id}-details` : undefined;
  const control = Children.only(children);
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline gap-1">
        <Label htmlFor={id}>{label}</Label>
        {required ? <RequiredMark /> : <span className="text-xs text-muted-foreground">{optional}</span>}
      </div>
      {isValidElement(control)
        ? cloneElement(control, {
            id,
            'aria-invalid': error ? true : undefined,
            'aria-required': required,
            'aria-describedby': [noteId, detailsId].filter(Boolean).join(' ') || undefined,
          })
        : control}
      {/* Always one line high: an error that appears on leaving the field must not move the button being clicked. */}
      <div className="min-h-4 text-xs">
        {error ? (
          <p id={noteId} role="alert" className="text-danger">
            {error}
          </p>
        ) : hint ? (
          <p id={noteId} className="text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      {details ? (
        <div id={detailsId} className="text-xs">
          {details}
        </div>
      ) : null}
    </div>
  );
}
