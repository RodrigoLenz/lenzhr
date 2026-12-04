import { Attendance, Values } from './models';

const locale = 'pt-BR';
const timeZone = 'America/Sao_Paulo';

export function dateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return [values['year'], values['month'], values['day']].join('-');
}

export function shiftDate(value: string, days: number): string {
  const date = new Date(value + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDate(value: string): string {
  if (!value) return '—';
  if (/^\d{4}-\d{2}$/.test(value)) {
    return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone })
      .format(new Date(value + '-01T12:00:00Z')).replace('.', '');
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split('-').reverse().join('/');
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value :
    new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short', timeZone }).format(date);
}

export function fullDate(): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone })
    .format(new Date());
}

export function normalize(value: unknown): string {
  return String(value ?? '').trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

export function tenure(start: string): string {
  if (!start) return '—';
  const [year, month, day] = start.split('-').map(Number);
  const [nowYear, nowMonth, nowDay] = dateKey().split('-').map(Number);
  const months = Math.max(0, (nowYear - year) * 12 + nowMonth - month - Number(nowDay < day));
  if (!months) return 'Menos de 1 mês';
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  return [
    years ? years + (years === 1 ? ' ano' : ' anos') : '',
    remainder ? remainder + (remainder === 1 ? ' mês' : ' meses') : ''
  ].filter(Boolean).join(' e ');
}

export function recentBusinessDays(count: number): string[] {
  const days: string[] = [];
  for (let day = dateKey(); days.length < count; day = shiftDate(day, -1)) {
    const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
    if (weekday > 0 && weekday < 6) days.push(day);
  }
  return days;
}

export function benefitPeriod(values: Values): { start: string; end: string; workdays: number } | undefined {
  const reference = String(values['reference'] || '');
  const modality = String(values['modality'] || '');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(reference) || !modality) return undefined;
  const [year, month] = reference.split('-').map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const interval = ({ Diário: 1, Semanal: 7, Quinzenal: 15, Mensal: last } as Record<string, number>)[modality];
  if (!interval) return undefined;
  const intervalCount = modality === 'Quinzenal' ? 2 : Math.ceil(last / interval);
  const block = Number(values['cycle'] || 1);
  if (!Number.isInteger(block) || block < 1 || block > intervalCount) return undefined;
  const start = 1 + (block - 1) * interval;
  const end = block === intervalCount ? last : start + interval - 1;
  const saturday = values['schedule'] === 'Segunda a sábado';
  let workdays = 0;
  for (let day = start; day <= end; day++) {
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    if (weekday > 0 && (weekday < 6 || saturday)) workdays++;
  }
  const key = (day: number) => reference + '-' + String(day).padStart(2, '0');
  return { start: key(start), end: key(end), workdays };
}

export function attendanceHours(day: Attendance): string {
  const minutes = (time: string) => {
    const [hours, mins] = time.split(':').map(Number);
    return hours * 60 + mins;
  };
  let total = 0;
  for (let i = 1; i < day.punches.length; i += 2) {
    total += minutes(day.punches[i]) - minutes(day.punches[i - 1]);
  }
  return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
}

export const isTime = (value: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
