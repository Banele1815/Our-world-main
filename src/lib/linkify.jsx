export function linkify(text) {
  const urlPattern = /(https?:\/\/[^\s]+)/g;
  return String(text)
    .split(urlPattern)
    .map((part, i) =>
      /^https?:\/\//.test(part) ? (
        <a key={i} href={part} target="_blank" rel="noopener noreferrer">
          {part}
        </a>
      ) : (
        part
      ),
    );
}
