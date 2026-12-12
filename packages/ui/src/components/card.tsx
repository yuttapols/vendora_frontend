import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../cn';

/**
 * The only card in the back office. `h-full` + a stretched grid row makes neighbours equally tall;
 * CardBody grows, so a footer always sits at the bottom.
 */
export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      className={cn(
        'flex h-full min-w-0 flex-col rounded-card border border-border bg-surface p-5 text-body shadow-card md:p-6',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'mb-4 flex flex-wrap justify-between gap-x-4 gap-y-3',
        subtitle ? 'items-start' : 'items-center',
        className,
      )}
    >
      <div className="min-w-0">
        <CardTitle>{title}</CardTitle>
        {subtitle ? <CardDescription className="mt-0.5">{subtitle}</CardDescription> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return (
    <h2 className={cn('font-display text-base leading-6 font-bold text-foreground', className)} {...props} />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-[0.8125rem] leading-5 text-muted-foreground', className)} {...props} />;
}

export function CardBody({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex min-w-0 flex-1 flex-col', className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<'footer'>) {
  return <footer className={cn('mt-4', className)} {...props} />;
}
