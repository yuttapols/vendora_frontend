import { validation } from '@vendora/api-client';

/** The slug of a /s/{slug} URL, or null when no shop can have that name: it then never reaches the API. */
export function shopSlug(raw: string | undefined): string | null {
  const parsed = validation.slug.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
