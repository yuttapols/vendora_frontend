import type { ComponentProps } from 'react';
import { Toaster as Sonner, toast } from 'sonner';

export { toast };

/** Mount once per app; show messages with toast.success(displayMessage) or toast.error(...). */
export function Toaster(props: ComponentProps<typeof Sonner>) {
  return <Sonner position="top-center" richColors closeButton {...props} />;
}
