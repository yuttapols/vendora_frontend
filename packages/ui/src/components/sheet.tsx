import { Dialog as SheetPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../cn';
import { ignoreToasts } from './toast';

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;
export const SheetTitle = SheetPrimitive.Title;
export const SheetDescription = SheetPrimitive.Description;

const sides = {
  bottom: 'inset-x-0 bottom-0 max-h-[90dvh] rounded-t-card',
  left: 'inset-y-0 left-0 w-72 max-w-[85vw]',
  right: 'inset-y-0 right-0 w-80 max-w-[85vw]',
};

/** Bottom sheet on phones, side drawer elsewhere. */
export function SheetContent({
  side = 'bottom',
  className,
  children,
  ...props
}: ComponentProps<typeof SheetPrimitive.Content> & { side?: keyof typeof sides }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-40 bg-black/50" />
      <SheetPrimitive.Content
        onInteractOutside={ignoreToasts}
        className={cn(
          'fixed z-50 overflow-y-auto bg-surface p-4 shadow-xl focus:outline-none',
          sides[side],
          className,
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}
