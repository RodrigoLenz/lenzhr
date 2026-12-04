import { computed, Inject, Injectable, InjectionToken, signal } from '@angular/core';
import { allowed, defaultsFor, can, temporaryPassword } from './access';
import { demoAccounts, seedAttendance, seedCatalog, seedRows } from './demo-data';
import { benefitPeriod, dateKey, formatDate, isDate, isTime, normalize, recentBusinessDays } from './format';
import { Attendance, Collection, Field, ModuleId, Permission, RecordPage, Role, Row, Values, required } from './models';
import { permissionTargets, targetForRole, userTargets } from './navigation';
import { recordPages } from './record-pages';
import { isHourly } from '../features/documents/document-pages';
import { roles } from '../features/users/users-page';

type ImportMode = 'create' | 'update' | 'both';
type InternStorage = Pick<Storage, 'getItem' | 'setItem'>;
const internStorageKey = 'lenzhr.intern-history';
const INTERN_STORAGE = new InjectionToken<InternStorage | null>('Armazenamento de frequência', {
  providedIn: 'root',
  factory: () => {
    try { return globalThis.localStorage ?? null; } catch { return null; }
  }
});
const newId = () => crypto.randomUUID();
const value = (values: Values, key: string) => String(values[key] ?? '');

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly records = signal(structuredClone(seedRows));
  private readonly days = signal<Attendance[]>(structuredClone(seedAttendance));
  private readonly catalogs = signal(structuredClone(seedCatalog));
  private readonly session = signal('');
  readonly currentUser = computed(() =>
    this.records().users.find(user => user.id === this.session() && user.values['active'] === true));
  readonly role = computed(() => this.currentUser()?.values['role'] as Role | undefined);
  readonly demoAccounts = demoAccounts;
  readonly pointIntegration = signal(false).asReadonly();
  readonly employeeIntegration = signal(false).asReadonly();
  readonly feedback = signal('');

  constructor(@Inject(INTERN_STORAGE) private readonly internStorage: InternStorage | null = null) {
    try {
      const stored = this.internStorage?.getItem(internStorageKey);
      if (!stored) return;
      const { interns, days } = JSON.parse(stored);
      if (!Array.isArray(interns) || !Array.isArray(days)) return;
      this.records.update(records => ({ ...records, interns }));
      this.days.set(days);
    } catch {
      // The demo can still open if browser storage is unavailable or unreadable.
    }
  }

  signIn(username: string, password: string): boolean {
    const user = this.records().users.find(entry => entry.values['active'] &&
      normalize(entry.values['username']) === normalize(username) && entry.values['password'] === password);
    if (!user) return false;
    this.session.set(user.id);
    return true;
  }

  signInDemo(id: string): boolean {
    if (!demoAccounts.some(account => account.id === id)) return false;
    if (!this.records().users.some(user => user.id === id && user.values['active'])) return false;
    this.session.set(id);
    return true;
  }

  signOut(): void {
    this.session.set('');
    this.feedback.set('');
  }

  permits(id: ModuleId, action: Permission, row?: Row, role?: Role): boolean {
    const user = this.currentUser();
    if (id === 'users') {
      const targetRole = role ?? row?.values['role'] as Role | undefined;
      return targetRole ? can(user, targetForRole[targetRole], action) : userTargets.some(target => can(user, target, action));
    }
    if (!can(user, id, action)) return false;
    if (!row || this.role() !== 'Gestor') return true;
    const staff = this.records().employees.find(employee => employee.id === row.values['employeeId']);
    const sector = row.values['sector'] ?? staff?.values['sector'];
    return !!sector && (user?.sectors ?? []).includes(String(sector));
  }

  hasModule(id: ModuleId): boolean {
    return (['read', 'create', 'update'] as const).some(action => this.permits(id, action));
  }

  catalog(kind: 'position' | 'sector'): string[] {
    return this.catalogs()[kind];
  }

  rows(id: Collection): Row[] {
    return this.records()[id].filter(row => this.permits(id, 'read', row));
  }

  row(id: Collection, key: string, action: Permission = 'read'): Row | undefined {
    const row = this.records()[id].find(entry => entry.id === key);
    return row && this.permits(id, action, row) ? row : undefined;
  }

  employees(): Row[] {
    return this.records().employees.filter(employee => this.role() === 'Gestor'
      ? (this.currentUser()?.sectors ?? []).includes(value(employee.values, 'sector'))
      : !!this.currentUser());
  }

  employee(id: unknown): Row | undefined {
    return this.employees().find(employee => employee.id === id);
  }

  managers(): { value: string; label: string }[] {
    if (!this.currentUser()) return [];
    return this.records().users.filter(user => user.values['role'] === 'Gestor')
      .map(user => ({ value: user.id, label: value(user.values, 'name') }))
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
  }

  attendance(internId: string, from = '', to = ''): Attendance[] {
    const intern = this.row('interns', internId);
    if (!intern?.values['attendance']) return [];
    return this.days().filter(day => day.internId === internId && (!from || day.date >= from) && (!to || day.date <= to))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  addCatalog(kind: 'position' | 'sector', name: string, page: Collection, existing?: Row): string {
    if (!this.permits(page, existing ? 'update' : 'create', existing)) throw new Error('Acesso insuficiente.');
    const clean = name.trim();
    if (!clean) throw new Error('Informe um nome.');
    const same = this.catalog(kind).find(option => normalize(option) === normalize(clean));
    if (same) return same;
    this.catalogs.update(list => ({ ...list, [kind]: [...list[kind], clean].sort((a, b) => a.localeCompare(b, 'pt-BR')) }));
    return clean;
  }

  save(id: Collection, input: Row, options?: { resetPassword: boolean }): Row[] {
    const existing = this.records()[id].find(row => row.id === input.id);
    if (input.id && !existing) throw new Error('Registro indisponível.');
    const next = this.prepare(id, input, this.records()[id], existing);
    if (id === 'users' && existing && options?.resetPassword) {
      let password: string;
      do { password = temporaryPassword(); } while (password === existing.values['password']);
      next[0].values['password'] = password;
    }
    this.replaceRows(id, this.merge(this.records()[id], next));
    this.feedback.set(next.length > 1 ? next.length + ' vagas abertas.' : 'Registro salvo com sucesso.');
    return next;
  }

  remove(page: RecordPage, row: Row): void {
    const existing = this.row(page.id, row.id, 'update');
    if (!page.remove || !existing) throw new Error('Registro indisponível para exclusão.');
    this.records.update(records => ({ ...records, [page.id]: records[page.id].filter(entry => entry.id !== row.id) }));
    this.feedback.set('Registro excluído.');
  }

  importRows(id: 'employees' | 'interns' | 'benefits', inputs: Values[], mode: ImportMode): number {
    let list = [...this.records()[id]];
    let count = 0;
    const keys = new Set<string>();
    inputs.forEach((input, index) => {
      try {
        const values = structuredClone(input);
        if (id === 'benefits') {
          const employee = this.employees().find(row => row.values['registration'] === values['registration']);
          if (!employee) throw new Error('Matrícula não encontrada.');
          values['employeeId'] = employee.id;
          delete values['registration'];
          values['cycle'] ??= 1;
          values['workdays'] ??= benefitPeriod(values)?.workdays ?? null;
        }
        const identify = (v: Values) => id === 'employees' ? value(v, 'registration') : id === 'interns' ?
          value(v, 'cpf').replace(/\D/g, '') :
          ['employeeId', 'reference', 'modality', 'cycle'].map(key => key === 'cycle' ? v[key] || 1 : v[key]).join('/');
        const key = identify(values);
        if (keys.has(key)) throw new Error('Há uma identificação duplicada no arquivo.');
        keys.add(key);
        const matches = list.filter(entry => identify(entry.values) === key);
        const existing = matches[0];
        if ((mode === 'create' && existing) || (mode === 'update' && !existing)) return;
        if (id === 'benefits' && matches.length > 1) throw new Error('Há mais de um benefício cadastrado para este intervalo.');
        const inputRow = { ...existing, id: existing?.id || '', values: { ...existing?.values, ...values } };
        list = this.merge(list, this.prepare(id, inputRow, list, existing));
        count++;
      } catch (error) {
        throw new Error('Linha ' + (index + 2) + ' — ' + (error as Error).message);
      }
    });
    this.replaceRows(id, list);
    return count;
  }

  saveAttendance(entry: Attendance): void {
    this.validateDay(entry);
    this.replaceAttendance(this.mergeDay(this.days(), entry));
    this.feedback.set('Frequência atualizada.');
  }

  importAttendance(inputs: Values[]): number {
    let days = [...this.days()];
    const keys = new Set<string>();
    inputs.forEach((input, index) => {
      try {
        const cpf = (v: Values) => value(v, 'cpf').replace(/\D/g, '');
        const intern = this.records().interns.find(row => cpf(row.values) === cpf(input));
        if (!intern) throw new Error('CPF de estagiário não encontrado.');
        const key = intern.id + value(input, 'date');
        if (keys.has(key)) throw new Error('Há uma frequência duplicada no arquivo.');
        keys.add(key);
        const entry: Attendance = {
          internId: intern.id, date: value(input, 'date'), status: value(input, 'status') as Attendance['status'],
          punches: value(input, 'punches').split(/\s+/).filter(Boolean).sort(),
          origin: 'Planilha de frequência', reason: value(input, 'reason')
        };
        this.validateDay(entry);
        days = this.mergeDay(days, entry);
      } catch (error) {
        throw new Error('Linha ' + (index + 2) + ' — ' + (error as Error).message);
      }
    });
    this.replaceAttendance(days);
    return inputs.length;
  }

  display(row: Row, key: string): string {
    const values = row.values;
    const employee = this.employee(values['employeeId'])?.values;
    const raw = values[key];
    if (key === 'employee' || key === 'employeeId') return value(employee ?? {}, 'name') || '—';
    if (key === 'replacementId') return value(this.employee(raw)?.values ?? {}, 'name') || '—';
    if (key === 'manager') return this.managerName(raw) || '—';
    if (key === 'registration') return value(employee ?? values, 'registration') || '—';
    if (key === 'duration') {
      if (isHourly(values)) return value(values, 'startTime') + ' às ' + value(values, 'endTime');
      return value(values, 'days') + (values['days'] === 1 ? ' dia' : ' dias');
    }
    if (key === 'present' || key === 'absent') {
      return values['attendance'] ? String(this.attendance(row.id).filter(day =>
        day.status === (key === 'present' ? 'Presente' : 'Falta')).length) : '—';
    }
    if (key === 'discounted') return String(row.discounts?.length ?? 0);
    if (key === 'received') return value(values, 'workdays') + ' / ' + (Number(values['workdays']) - (row.discounts?.length ?? 0));
    if (key === 'active') return raw ? 'Ativo' : 'Inativo';
    if (key === 'attendance') return raw ? 'Habilitado' : 'Desabilitado';
    if (key === 'password') return '—';
    if (key === 'pay' && typeof raw === 'number') return raw.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    if (typeof raw === 'string' && /^\d{4}-\d{2}(?:-\d{2}(?:T.+)?)?$/.test(raw)) return formatDate(raw);
    return raw === null || raw === undefined || raw === '' ? '—' : String(raw);
  }

  query(page: RecordPage, filters: Values): Row[] {
    const managerLabel = filters['manager'] ? normalize(this.managerName(filters['manager'])) : '';
    const punchDates = page.id === 'punches' ? recentBusinessDays(3) : undefined;
    const rows = this.rows(page.id).filter(row => {
      const rawDate = value(row.values, page.order || 'date');
      const date = page.id === 'vacancies' && rawDate ? dateKey(new Date(rawDate)) : rawDate.slice(0, 10);
      if (punchDates && !punchDates.includes(date)) return false;
      return page.filters.every(field => {
        const key = field.key;
        const query = normalize(filters[key]);
        if (!query) return true;
        if (key === 'from') return date >= query;
        if (key === 'to') return date <= query;
        const employee = this.employee(row.values['employeeId'])?.values;
        if (key === 'issuer') return normalize([row.values['issuer'], row.values['license'], row.values['licenseState']].join(' ')).includes(query);
        if (field.type === 'manager') return normalize(row.values[key]) === query || normalize(row.values[key]) === managerLabel;
        const actual = normalize(row.values[key] ?? employee?.[key]);
        return ['select', 'employee', 'month'].includes(field.type || '') ? actual === query : actual.includes(query);
      });
    });
    return rows.sort((a, b) => page.order
      ? value(b.values, page.order).localeCompare(value(a.values, page.order))
      : value(a.values, 'name').localeCompare(value(b.values, 'name'), 'pt-BR'));
  }

  managerName(manager: unknown): string {
    const user = this.records().users.find(user => user.id === manager);
    return user ? value(user.values, 'name') : String(manager ?? '');
  }

  private replaceRows(id: Collection, rows: Row[]): void {
    if (id === 'interns') this.storeInternHistory(rows, this.days());
    this.records.update(records => ({ ...records, [id]: rows }));
  }

  private replaceAttendance(days: Attendance[]): void {
    this.storeInternHistory(this.records().interns, days);
    this.days.set(days);
  }

  private storeInternHistory(interns: Row[], days: Attendance[]): void {
    try {
      this.internStorage?.setItem(internStorageKey, JSON.stringify({ interns, days }));
    } catch {
      throw new Error('Não foi possível salvar o histórico de estagiários no navegador.');
    }
  }

  private merge(rows: Row[], updated: Row[]): Row[] {
    const ids = new Set(updated.map(row => row.id));
    return [...rows.filter(row => !ids.has(row.id)), ...updated];
  }

  private mergeDay(days: Attendance[], entry: Attendance): Attendance[] {
    return [...days.filter(day => day.internId !== entry.internId || day.date !== entry.date), entry];
  }

  private validateDay(entry: Attendance): void {
    const intern = this.row('interns', entry.internId, 'update');
    if (!intern?.values['attendance']) throw new Error('Controle de frequência indisponível.');
    if (!isDate(entry.date)) throw new Error('Informe uma data válida.');
    if (entry.date < value(intern.values, 'admission') ||
      (intern.values['endDate'] && entry.date > value(intern.values, 'endDate'))) {
      throw new Error('A data deve estar no período de atividade do estagiário.');
    }
    if (!['Presente', 'Falta', 'Abonado'].includes(entry.status)) throw new Error('Situação inválida.');
    if (entry.punches.some(punch => !isTime(punch)) || new Set(entry.punches).size !== entry.punches.length) {
      throw new Error('Informe horários válidos e sem duplicidade.');
    }
    if (entry.status === 'Presente' && !entry.punches.length) throw new Error('Adicione pelo menos um registro de horário.');
    if (entry.status === 'Abonado' && !entry.reason?.trim()) throw new Error('Informe o motivo do abono.');
  }

  private prepare(id: Collection, input: Row, list: Row[], existing?: Row): Row[] {
    const data: Values = Object.fromEntries(Object.entries(input.values).map(([key, field]) =>
      [key, typeof field === 'string' ? field.trim() : field]));
    const profile = id === 'users' ? data['role'] as Role : undefined;
    if (!this.permits(id, existing ? 'update' : 'create', existing, existing ? undefined : profile)) {
      throw new Error('Acesso insuficiente para salvar.');
    }
    if (id === 'users' && (!profile || !roles.includes(profile) ||
      (existing?.values['role'] !== profile && existing && !this.permits(id, 'create', undefined, profile)))) {
      throw new Error('Tipo de acesso indisponível.');
    }
    for (const field of recordPages[id].fields) {
      if (field.when && !field.when(data, !!existing)) {
        delete data[field.key];
        continue;
      }
      this.validateField(field, data, existing);
    }
    const duplicate = (key: string) => !!data[key] && list.some(row => row.id !== existing?.id &&
      normalize(row.values[key]) === normalize(data[key]));
    if (id === 'absences') {
      if (duplicate('control')) throw new Error('Este número de controle já está em uso.');
      if (isHourly(data) && value(data, 'startTime') >= value(data, 'endTime')) throw new Error('O fim deve ser posterior ao início.');
    }
    if (id === 'employees' && duplicate('registration')) throw new Error('Esta matrícula já está em uso.');
    if (id === 'users' && duplicate('username')) throw new Error('Este nome de usuário já está em uso.');
    if (data['endDate'] && value(data, 'endDate') < value(data, 'admission')) throw new Error('O desligamento deve ser posterior ao início.');
    const row: Row = { id: existing?.id || newId(), values: data };
    if (id === 'users' && profile) {
      if (existing) data['password'] = existing.values['password'];
      row.sectors = profile === 'Gestor' ? [...new Set(input.sectors ?? [])] : [];
      if (profile === 'Gestor' && (!row.sectors.length || row.sectors.some(sector => !this.catalog('sector').includes(sector)))) {
        throw new Error('Selecione pelo menos um setor gerenciado.');
      }
      row.permissions = profile === 'Superusuário' ? defaultsFor(profile) : Object.fromEntries(permissionTargets.map(({ id }) => [
        id, allowed(profile, id).filter(level => (input.permissions?.[id] ?? allowed(profile, id)).includes(level))
      ]));
    }
    if (id === 'benefits') {
      delete data['type'];
      const period = benefitPeriod(data);
      if (!period) throw new Error('Informe um intervalo válido para o mês e a modalidade.');
      row.discounts = (input.discounts ?? []).map(discount => ({ ...discount, reason: discount.reason.trim() }));
      if (row.discounts.some(discount => !isDate(discount.date) || discount.date < period.start || discount.date > period.end || !discount.reason)) {
        throw new Error('Os descontos precisam de motivo e data dentro do período.');
      }
      if (row.discounts.length > Number(data['workdays']) || new Set(row.discounts.map(discount => discount.date)).size !== row.discounts.length) {
        throw new Error('Informe dias descontados sem duplicidade e dentro do limite de dias úteis.');
      }
    }
    if (id !== 'vacancies') return [row];
    if (this.role() === 'Gestor' && !this.currentUser()?.sectors?.includes(value(data, 'sector'))) {
      throw new Error('Selecione um setor que você gerencia.');
    }
    data['opened'] = existing?.values['opened'] ?? new Date().toISOString();
    data['status'] ??= 'Aberto';
    if (data['closed'] && value(data, 'closed') < (existing?.values['opened'] ? dateKey(new Date(value(data, 'opened'))) : dateKey())) {
      throw new Error('O fechamento deve ser posterior à abertura.');
    }
    const quantity = existing ? 1 : Number(data['quantity'] || 1);
    delete data['quantity'];
    return Array.from({ length: quantity }, (_, index) => index === 0 ? row : { id: newId(), values: { ...data } });
  }

  private validateField(field: Field, data: Values, existing?: Row): void {
    const raw = data[field.key];
    if (raw === '' || raw === null || raw === undefined) {
      if (required(field, data)) throw new Error(field.label + ' é obrigatório.');
      return;
    }
    const text = String(raw);
    const options = field.catalog ? this.catalog(field.catalog) : field.options;
    const number = Number(raw);
    if ((field.pattern && !field.pattern.test(text)) ||
      (options && !options.includes(text)) ||
      (field.type === 'employee' && !this.employee(raw)) ||
      (field.type === 'manager' && raw !== existing?.values[field.key] && !this.managers().some(manager => manager.value === raw)) ||
      (field.type === 'digits' && !/^\d+$/.test(text)) ||
      (field.type === 'date' && !isDate(text)) ||
      (field.type === 'month' && !/^\d{4}-(0[1-9]|1[0-2])$/.test(text)) ||
      (field.type === 'time' && !isTime(text)) ||
      (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) ||
      (field.type === 'toggle' && typeof raw !== 'boolean') ||
      (field.type === 'number' && (!Number.isFinite(number) || (field.step !== 0.01 && !Number.isSafeInteger(number)) ||
        number < (field.min ?? -Infinity) || number > (field.max ?? Infinity)))) {
      throw new Error('Verifique o campo ' + field.label.toLowerCase() + '.');
    }
    if (field.type === 'number') data[field.key] = number;
  }
}
