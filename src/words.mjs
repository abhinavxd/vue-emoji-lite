// Match spaces, hyphens and underscores inside names while preserving emoticons and signed numbers.
export function normalize(text) {
  return text.toLowerCase().replace(/(?<=\w)[_-](?=\w)/g, ' ')
}
