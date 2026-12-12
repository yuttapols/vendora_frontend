import { useId } from 'react';
import { cn } from '../cn';

/** The flag before a language name. Decorative: the name or code is always written next to it or in the label. */
export function Flag({ locale, className }: { locale: 'th' | 'en'; className?: string }) {
  const clip = useId();
  return (
    <svg
      aria-hidden
      data-flag={locale}
      viewBox="0 0 60 40"
      className={cn('h-3.5 w-5.25 shrink-0 rounded-xs ring-1 ring-foreground/10', className)}
    >
      {locale === 'th' ? (
        <>
          <rect width="60" height="40" fill="#a51931" />
          <rect y="6.67" width="60" height="26.66" fill="#f4f5f8" />
          <rect y="13.33" width="60" height="13.34" fill="#2d2a4a" />
        </>
      ) : (
        <>
          <clipPath id={clip}>
            <path d="M30 20h30v20zv20h-30zh-30v-20zv-20h30z" />
          </clipPath>
          <rect width="60" height="40" fill="#012169" />
          <path d="M0 0l60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
          <path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" strokeWidth="5" clipPath={`url(#${clip})`} />
          <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" />
          <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="8" />
        </>
      )}
    </svg>
  );
}
