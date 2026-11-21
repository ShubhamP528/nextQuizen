/** Display helpers (same behaviour as the web app's lib/format.js). */

export function pct(n: number | null | undefined, digits?: number): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const d = digits ?? (Number.isInteger(n) ? 0 : 1);
  return `${n.toFixed(d)}%`;
}

export function plural(n: number, word: string, many = `${word}s`): string {
  return `${n} ${n === 1 ? word : many}`;
}

export function formatDate(value: string | null | undefined, opts: { time?: boolean } = {}): string {
  if (!value) return '';
  const d = new Date(value);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  const date = `${d.getDate()} ${MONTHS[d.getMonth()]}${sameYear ? '' : ` ${d.getFullYear()}`}`;
  if (!opts.time) return date;
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${date}, ${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`;
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function timeAgo(value: string | null | undefined): string {
  if (!value) return '';
  const s = (Date.now() - new Date(value).getTime()) / 1000;
  if (s < 60) return 'just now';
  const units: [number, string][] = [[60, 'minute'], [24, 'hour'], [7, 'day'], [4.35, 'week'], [12, 'month'], [Infinity, 'year']];
  let n = s / 60;
  for (const [size, name] of units) {
    if (n < size) {
      const v = Math.max(1, Math.floor(n));
      return `${v} ${name}${v === 1 ? '' : 's'} ago`;
    }
    n /= size;
  }
  return '';
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '—';
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${String(r).padStart(2, '0')}s`;
  return `${r}s`;
}

/** Countdown display: 9:05, 1:02:30 */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h ? `${h}:` : ''}${h ? String(m).padStart(2, '0') : m}:${String(r).padStart(2, '0')}`;
}

export function initials(name = ''): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() || '')
      .join('') || '?'
  );
}

export const letterFor = (i: number) => String.fromCharCode(65 + i);

export function roleLabel(role: string | null, terms?: { admin: string; instructor: string; member: string }): string {
  if (!role) return '';
  if (role === 'owner') return 'Owner';
  if (!terms) return role;
  return ({ admin: terms.admin, instructor: terms.instructor, member: terms.member } as Record<string, string>)[role] ?? role;
}
