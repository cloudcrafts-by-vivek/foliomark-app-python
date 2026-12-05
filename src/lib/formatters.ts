export function formatBytes(bytes?: number): string {
  if (bytes === undefined || bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function countTextStats(text: string): {
  words: number;
  chars: number;
  readingMinutes: number;
} {
  const trimmed = text.trim();
  if (!trimmed) {
    return { words: 0, chars: 0, readingMinutes: 0 };
  }
  const words = trimmed.split(/\s+/).length;
  const chars = text.length;
  const readingMinutes = Math.max(1, Math.ceil(words / 225));
  return { words, chars, readingMinutes };
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
