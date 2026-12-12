/** Base URL for the client: the env values end in /api/v1 (doc 10 §4), and so do the generated paths. */
export function apiOrigin(base: string | undefined): string {
  return (base ?? '').replace(/\/api\/v1\/?$/, '');
}
