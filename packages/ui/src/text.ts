// Thai vowels written before the consonant they follow in speech (เ แ โ ใ ไ).
const LEADING_VOWELS = /^[เ-ไ]+/;

const firstLetter = (word: string) => Array.from(word.replace(LEADING_VOWELS, ''))[0]?.toUpperCase() ?? '';

/** First letter of a name, skipping Thai leading vowels; "?" when empty. */
export function initialOf(name: string | null | undefined): string {
  return firstLetter((name ?? '').trim()) || '?';
}

/** Avatar letters: first and last word, one letter each; "?" when empty. */
export function initialsOf(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/);
  const last = words.length > 1 ? firstLetter(words.at(-1) ?? '') : '';
  return firstLetter(words[0] ?? '') + last || '?';
}
