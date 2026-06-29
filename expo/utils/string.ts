export function pluralize(word: string, count: number): string {
  if (count === 1) return word;

  // Basic rules
  if (word.endsWith("y") && !/[aeiou]y$/i.test(word)) {
    return word.slice(0, -1) + "ies";
  }

  if (/(s|sh|ch|x|z)$/i.test(word)) {
    return word + "es";
  }

  return word + "s";
}
