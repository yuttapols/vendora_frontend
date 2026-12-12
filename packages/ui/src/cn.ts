import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Our own token names, so `min-h-8` can replace `min-h-control` and so on.
const twMerge = extendTailwindMerge({
  extend: {
    theme: { spacing: ['control'], radius: ['card', 'control', 'button', 'pill'], shadow: ['card'] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
