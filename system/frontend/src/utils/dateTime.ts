const EXPLICIT_TIMEZONE = /(Z|[+-]\d{2}:?\d{2})$/i;

function parseApiTimestamp(value: string) {
  const raw = value.trim();
  const normalized = EXPLICIT_TIMEZONE.test(raw) ? raw : `${raw}Z`;
  return new Date(normalized);
}

export function formatLocalDateTime(value: string | null | undefined, fallback = '暂无') {
  if (!value) return fallback;
  const date = parseApiTimestamp(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
