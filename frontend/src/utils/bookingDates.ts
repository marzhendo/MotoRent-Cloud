export function getTodayLocalYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return getTodayLocalYmd();
  const next = new Date(y, m - 1, d + days);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(
    next.getDate()
  ).padStart(2, '0')}`;
}

export function diffDaysYmd(startYmd: string, endYmd: string): number {
  const [sy, sm, sd] = startYmd.split('-').map(Number);
  const [ey, em, ed] = endYmd.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 1;
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  const diff = Math.round((endUtc - startUtc) / 86_400_000);
  return Math.max(1, Math.min(90, diff));
}

export const BLOCKED_DAY_KEYS = new Set(['-', '+', '.', ',', 'e', 'E']);

export function parseDayInput(raw: string): { text: string; days: number | null } {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return { text: '', days: null };
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { text: '', days: null };
  }
  const clamped = Math.min(90, parsed);
  return { text: String(clamped), days: clamped };
}
