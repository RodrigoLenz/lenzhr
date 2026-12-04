import { benefitPeriod, dateKey } from './format';
import { Row } from './models';
import { WorkspaceService } from './workspace.service';
import { readTemplate } from '../shared/spreadsheet';

describe('Fluxos demonstrativos do LenzHR', () => {
  let workspace: WorkspaceService;

  beforeEach(() => {
    workspace = new WorkspaceService();
    workspace.signInDemo('usr-1');
  });

  it('restringe os gestores ao setor e aos níveis de autorização permitidos', () => {
    workspace.signInDemo('usr-3');
    expect(workspace.rows('employees').length).toBeGreaterThan(0);
    expect(workspace.rows('employees').every(row => row.values['sector'] === 'Operações')).toBeTrue();
    expect(workspace.row('employees', 'emp-2')).toBeUndefined();
    expect(workspace.permits('vacancies', 'create')).toBeTrue();
    expect(workspace.permits('vacancies', 'update')).toBeFalse();
    expect(workspace.hasModule('users')).toBeFalse();
  });

  it('restringe administradores ao gerenciamento de gestores', () => {
    workspace.signInDemo('usr-2');
    expect(workspace.rows('users').map(user => user.values['role'])).toEqual(['Gestor']);
    expect(workspace.permits('users', 'create', undefined, 'Administrador')).toBeFalse();
    expect(workspace.hasModule('errors')).toBeFalse();
  });

  it('valida o intervalo em horas e impede a duplicação do número de controle', () => {
    const values = {
      employeeId: 'emp-1', date: dateKey(), type: 'Declaração de horas', issuer: 'Clínica Exemplo',
      startTime: '08:00', endTime: '07:59', control: 'QA-001'
    };
    expect(() => workspace.save('absences', { id: '', values })).toThrowError(/posterior/);
    const valid = { id: '', values: { ...values, endTime: '09:00' } };
    const [first] = workspace.save('absences', valid);
    expect(workspace.display(first, 'duration')).toBe('08:00 às 09:00');
    expect(() => workspace.save('absences', valid)).toThrowError(/já está em uso/);
    const [second] = workspace.save('absences', { id: '', values: { ...valid.values, control: 'QA-002' } });
    expect(second.id).not.toBe(first.id);
  });

  it('abre registros individuais e restringe replicação ao aumento do quadro', () => {
    const row: Row = { id: '', values: {
      position: 'Assistente administrativo', contract: 'CLT', sector: 'Operações', shift: 'Manhã',
      reason: 'Aumento do quadro', education: 'Ensino médio', description: 'Vaga demonstrativa', quantity: 3, manager: 'usr-3'
    } };
    const rows = workspace.save('vacancies', row);
    expect(new Set(rows.map(entry => entry.id)).size).toBe(3);
    expect(rows.every(entry => entry.values['status'] === 'Aberto' && workspace.display(entry, 'manager') === 'Juliana Melo')).toBeTrue();
    expect(workspace.save('vacancies', { ...row, values: { ...row.values, reason: 'Transferência' } }).length).toBe(1);
  });

  it('calcula o último intervalo do mês e aplica dias de desconto', () => {
    const values = { employeeId: 'emp-1', type: 'VA', reference: '2026-01', schedule: 'Segunda a sexta',
      modality: 'Quinzenal', cycle: 2, creditDate: '2026-01-16', workdays: 11 };
    expect(benefitPeriod(values)).toEqual({ start: '2026-01-16', end: '2026-01-31', workdays: 11 });
    const [row] = workspace.save('benefits', {
      id: '', values, discounts: [{ date: '2026-01-19', reason: 'Afastamento' }]
    });
    expect(workspace.display(row, 'received')).toBe('11 / 10');
    expect(row.values['type']).toBeUndefined();
  });

  it('exige número e UF válidos e vincula o afastamento a um gestor cadastrado', () => {
    const values = { employeeId: 'emp-1', date: dateKey(), type: 'Atestado médico', issuer: 'Clínica Exemplo', days: 1 };
    expect(() => workspace.save('absences', { id: '', values: { ...values, license: 'CRM 007', licenseState: 'SP' } })).toThrowError(/crm/i);
    expect(() => workspace.save('absences', { id: '', values: { ...values, license: '007' } })).toThrowError(/UF/);
    const valid = { ...values, license: '007', licenseState: 'SP' };
    expect(() => workspace.save('absences', { id: '', values: { ...valid, manager: 'usr-2' } })).toThrowError(/gestor/);
    const [row] = workspace.save('absences', { id: '', values: { ...valid, manager: 'usr-3' } });
    expect(row.values['license']).toBe('007');
    expect(workspace.display(row, 'manager')).toBe('Juliana Melo');
  });

  it('recupera todos os dias salvos e aplica o período inclusivo após recarregar a aplicação', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
    workspace = new WorkspaceService(storage);
    workspace.signInDemo('usr-1');
    const [intern] = workspace.save('interns', { id: '', values: {
      name: 'Estagiário Exemplo', cpf: '00000001100', sector: 'Operações', shift: 'Manhã', birth: '2004-05-01',
      admission: '2025-12-01', active: true, attendance: true
    } });
    const dates = ['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09'];
    for (const date of dates) workspace.saveAttendance({ internId: intern.id, date, status: 'Falta', punches: [], origin: 'Teste' });
    const reloaded = new WorkspaceService(storage);
    reloaded.signInDemo('usr-1');
    expect(reloaded.attendance(intern.id).map(day => day.date)).toEqual([...dates].reverse());
    expect(reloaded.attendance(intern.id, '2026-01-06', '2026-01-07').map(day => day.date)).toEqual(['2026-01-07', '2026-01-06']);
  });

  it('redefine a senha somente quando solicitado e permite entrar com a nova senha', () => {
    const user = workspace.row('users', 'usr-3', 'update')!;
    const previous = String(user.values['password']);
    expect(workspace.save('users', user)[0].values['password']).toBe(previous);
    const [updated] = workspace.save('users', user, { resetPassword: true });
    const password = String(updated.values['password']);
    expect(password).toMatch(/^[a-zA-Z0-9]{8}$/);
    expect(workspace.signIn('juliana.melo', previous)).toBeFalse();
    expect(workspace.signIn('juliana.melo', password)).toBeTrue();
  });

  it('preserva os cadastros quando uma linha da importação é inválida', () => {
    const csv = 'matricula;nome;cpf;nascimento;admissao;cargo;setor;ativo;desligamento\n' +
      '9101;"Lucas; Exemplo";00000009100;1999-03-01;2026-01-12;Assistente administrativo;Operações;sim;\n' +
      '9102;Outra Pessoa;00000009200;1999-03-01;2026-01-12;Assistente administrativo;Setor inexistente;sim;';
    const input = readTemplate('employees', csv);
    expect(input[0]['name']).toBe('Lucas; Exemplo');
    expect(() => workspace.importRows('employees', input, 'both')).toThrowError(/Linha 3/);
    expect(workspace.rows('employees').some(row => row.values['registration'] === '9101')).toBeFalse();
    expect(workspace.importRows('employees', input.slice(0, 1), 'both')).toBe(1);
  });
});
