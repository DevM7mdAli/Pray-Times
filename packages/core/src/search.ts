/** Ignores vowel marks and the spellings of alef, so a plain keyboard finds a title. */
export function searchable(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\p{Mn}\u0640]/gu, "")
    .replaceAll("ٱ", "ا")
    .replaceAll("ى", "ي")
    .replaceAll("ة", "ه")
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[‘’ʿʾ']/g, "")
    .toLowerCase()
    .trim();
}

/** Whether every word of the query is somewhere in the text. */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = searchable(text);
  return searchable(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
