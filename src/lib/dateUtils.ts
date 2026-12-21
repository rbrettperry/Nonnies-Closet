function parseTimestamp(timestamp: string | Date | null | undefined): Date | null {
  if (!timestamp) return null;
  if (timestamp instanceof Date) {
    return Number.isNaN(timestamp.getTime()) ? null : timestamp;
  }
  const normalized = timestamp.includes('T') ? timestamp : timestamp.replace(' ', 'T');
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function toTimestampMs(timestamp: string | Date | null | undefined): number {
  return parseTimestamp(timestamp)?.getTime() ?? 0;
}

export function formatListingDate(timestamp: string | Date | null | undefined): string {
  const date = parseTimestamp(timestamp);
  if (!date) {
    return 'Just now';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
