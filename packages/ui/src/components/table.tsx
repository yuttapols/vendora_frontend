import type { ComponentProps } from 'react';
import { cn } from '../cn';

export function Table({ className, ...props }: ComponentProps<'table'>) {
  // relative: keeps sr-only cells (absolute) inside the scroll box, or they widen the page.
  return (
    <div className="relative w-full overflow-x-auto">
      <table className={cn('w-full border-collapse text-sm tabular-nums', className)} {...props} />
    </div>
  );
}

export const TableHeader = (props: ComponentProps<'thead'>) => <thead {...props} />;
export const TableBody = (props: ComponentProps<'tbody'>) => <tbody {...props} />;

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return <tr className={cn('border-b border-border', className)} {...props} />;
}

export function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return <th className={cn('px-3 py-2 text-left font-medium text-muted-foreground', className)} {...props} />;
}

export function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('px-3 py-2 text-foreground', className)} {...props} />;
}
