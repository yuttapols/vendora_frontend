// Thai vowels written before the consonant they follow in speech (เ แ โ ใ ไ).
const LEADING_VOWELS = /^[เ-ไ]+/;

/** Avatar letter: first letter of a name, skipping Thai leading vowels; "?" when empty. */
export function initialOf(name: string | null | undefined): string {
  const trimmed = (name ?? '').trim().replace(LEADING_VOWELS, '');
  return trimmed ? Array.from(trimmed)[0]!.toUpperCase() : '?';
}
