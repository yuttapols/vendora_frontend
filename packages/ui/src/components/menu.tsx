import { DropdownMenu, Popover } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../cn';

const panel =
  'z-50 rounded-card border border-border bg-surface p-1.5 text-body shadow-lg focus:outline-none';

export const Menu = DropdownMenu.Root;
export const MenuTrigger = DropdownMenu.Trigger;

export function MenuContent({ className, ...props }: ComponentProps<typeof DropdownMenu.Content>) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align="end"
        sideOffset={8}
        className={cn(panel, 'min-w-52', className)}
        {...props}
      />
    </DropdownMenu.Portal>
  );
}

const item =
  'flex min-h-control cursor-pointer items-center gap-2.5 rounded-control px-3 text-sm font-medium text-foreground outline-none data-highlighted:bg-muted data-[state=checked]:bg-primary-soft data-[state=checked]:text-primary-readable [&_svg]:size-4 [&_svg]:shrink-0';

export function MenuItem({ className, ...props }: ComponentProps<typeof DropdownMenu.Item>) {
  return <DropdownMenu.Item className={cn(item, className)} {...props} />;
}

export const MenuRadioGroup = DropdownMenu.RadioGroup;
export function MenuRadioItem({ className, ...props }: ComponentProps<typeof DropdownMenu.RadioItem>) {
  return <DropdownMenu.RadioItem className={cn(item, className)} {...props} />;
}

export function MenuLabel({ className, ...props }: ComponentProps<typeof DropdownMenu.Label>) {
  return <DropdownMenu.Label className={cn('px-3 py-2', className)} {...props} />;
}

export function MenuSeparator() {
  return <DropdownMenu.Separator className="my-1.5 h-px bg-border" />;
}

export const PopoverRoot = Popover.Root;
export const PopoverTrigger = Popover.Trigger;
export function PopoverContent({ className, ...props }: ComponentProps<typeof Popover.Content>) {
  return (
    <Popover.Portal>
      <Popover.Content align="end" sideOffset={8} className={cn(panel, 'w-80', className)} {...props} />
    </Popover.Portal>
  );
}
