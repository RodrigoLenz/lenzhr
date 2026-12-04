import { benefitPeriod, dateKey, recentBusinessDays, shiftDate } from './format';
import { Attendance, Collection, Row, Values } from './models';

const row = (id: string, values: Values): Row => ({ id, values });
const today = dateKey();
const day = (days: number) => shiftDate(today, -days);
const sectorNames = ['Operações', 'Financeiro', 'Recursos Humanos', 'Comercial', 'Tecnologia'];
const positions = ['Analista de operações', 'Assistente administrativo', 'Analista financeiro', 'Analista de RH',
  'Consultor comercial', 'Desenvolvedor', 'Supervisor de operações'];
const staff = [
  ['Mariana Costa', '0', '0'], ['Gabriel Almeida', '1', '2'], ['Beatriz Ribeiro', '2', '3'],
  ['Lucas Martins', '3', '4'], ['Camila Santos', '4', '5'], ['Rafael Lima', '0', '6'],
  ['Isabela Ferreira', '1', '1'], ['Felipe Oliveira', '3', '4'], ['Ana Rodrigues', '2', '3'],
  ['João Pereira', '0', '0'], ['Sofia Carvalho', '4', '5'], ['Pedro Gomes', '0', '1']
];

export const demoAccounts = [
  { id: 'usr-1', name: 'Helena Duarte', username: 'helena.duarte', role: 'Superusuário' },
  { id: 'usr-2', name: 'André Nunes', username: 'andre.nunes', role: 'Administrador' },
  { id: 'usr-3', name: 'Juliana Melo', username: 'juliana.melo', role: 'Gestor' }
] as const;
export const demoPassword = 'Lenz2026';
const reference = today.slice(0, 7);
const monthly = { reference, schedule: 'Segunda a sexta', modality: 'Mensal', cycle: 1 };
const days = benefitPeriod(monthly)!;

export const seedCatalog = { sector: sectorNames, position: positions };
export const seedRows: Record<Collection, Row[]> = {
  employees: staff.map(([name, sector, position], index) => row('emp-' + (index + 1), {
    name, registration: String(1001 + index), cpf: '000.000.' + String(index + 1).padStart(3, '0') + '-00',
    birth: '1994-06-12', admission: '2021-03-' + String(index + 1).padStart(2, '0'),
    sector: sectorNames[Number(sector)], position: positions[Number(position)], active: true
  })),
  interns: [
    row('int-1', { name: 'Luísa Rocha', cpf: '000.000.051-00', sector: 'Operações', shift: 'Manhã', birth: '2004-04-14', admission: '2025-08-01', active: true, attendance: true }),
    row('int-2', { name: 'Caio Monteiro', cpf: '000.000.052-00', sector: 'Tecnologia', shift: 'Tarde', birth: '2003-10-20', admission: '2025-10-12', active: true, attendance: true }),
    row('int-3', { name: 'Clara Azevedo', cpf: '000.000.053-00', sector: 'Financeiro', shift: 'Manhã', birth: '2005-02-15', admission: '2026-01-12', active: true, attendance: false })
  ],
  absences: [
    row('abs-1', { employeeId: 'emp-1', date: day(1), type: 'Atestado médico', days: 2, cid: 'J06.9', control: 'AF-001', issuer: 'Dra. Renata Lopes', license: '41582', licenseState: 'SP', manager: 'usr-3' }),
    row('abs-2', { employeeId: 'emp-2', date: day(3), type: 'Declaração de horas', startTime: '08:30', endTime: '11:15', control: 'AF-002', issuer: 'Clínica Horizonte' }),
    row('abs-3', { employeeId: 'emp-5', date: day(4), type: 'Atestado odontológico', days: 1, control: 'AF-003', issuer: 'Dr. Eduardo Prado', license: '30261', licenseState: 'SP' }),
    row('abs-4', { employeeId: 'emp-6', date: day(8), type: 'Licença', days: 5, control: 'AF-004', issuer: 'Recursos Humanos' }),
    row('abs-5', { employeeId: 'emp-9', date: day(12), type: 'Atestado médico', days: 3, cid: 'M54.5', control: 'AF-005', issuer: 'Dra. Renata Lopes', license: '41582', licenseState: 'SP' })
  ],
  warnings: [
    row('war-1', { employeeId: 'emp-6', date: day(4), type: 'Advertência', reason: 'Procedimento interno', status: 'Disponível', description: 'Registro demonstrativo de orientação formal.' }),
    row('war-2', { employeeId: 'emp-4', date: day(11), type: 'Advertência', reason: 'Atrasos recorrentes', status: 'Aplicado', description: 'Registro demonstrativo de acompanhamento de horários.' })
  ],
  benefits: [
    row('ben-1', { ...monthly, employeeId: 'emp-1', creditDate: days.start, workdays: days.workdays }),
    { ...row('ben-2', { ...monthly, employeeId: 'emp-3', creditDate: days.start, workdays: days.workdays }),
      discounts: [{ date: days.start, reason: 'Afastamento' }] },
    row('ben-3', { ...monthly, employeeId: 'emp-5', creditDate: days.start, workdays: days.workdays })
  ],
  vacancies: [
    row('vac-1', { position: 'Analista de operações', sector: 'Operações', contract: 'CLT', shift: 'Integral', reason: 'Aumento do quadro', education: 'Superior completo', description: 'Acompanhamento dos processos de operação.', opened: day(1) + 'T13:30:00Z', manager: 'Juliana Melo', status: 'Aberto' }),
    row('vac-2', { position: 'Desenvolvedor', sector: 'Tecnologia', contract: 'Estágio', shift: 'Tarde', reason: 'Aumento do quadro', education: 'Superior cursando', description: 'Apoio ao desenvolvimento de aplicações.', opened: day(3) + 'T16:40:00Z', manager: 'André Nunes', status: 'Documentação pendente', candidate: 'Bruno Dias' }),
    row('vac-3', { position: 'Consultor comercial', sector: 'Comercial', contract: 'CLT', shift: 'Integral', reason: 'Aumento do quadro', education: 'Ensino médio completo', description: 'Atendimento e relacionamento com clientes.', opened: day(10) + 'T15:10:00Z', manager: 'Helena Duarte', status: 'Aberto' })
  ],
  users: demoAccounts.map(account => ({
    ...row(account.id, { name: account.name, username: account.username, role: account.role, password: demoPassword, active: true }),
    sectors: account.role === 'Gestor' ? ['Operações'] : []
  })),
  punches: recentBusinessDays(3).flatMap(date => [
    row('punch-1-' + date, { date, employeeId: 'emp-1', schedule: '08:00 às 17:00', punches: '08:00 · 12:00 · 13:00 · 17:00', status: 'OK' }),
    row('punch-2-' + date, { date, employeeId: 'emp-2', schedule: '08:00 às 17:00', punches: '08:21 · 12:00 · 13:00 · 17:00', status: 'Atraso' })
  ])
};

export const seedAttendance: Attendance[] = recentBusinessDays(20).flatMap((date, index) => [
  { internId: 'int-1', date, punches: index === 1 ? [] : ['08:00', '12:00', '12:30', '14:30'],
    status: index === 1 ? 'Falta' : 'Presente', origin: 'Planilha de frequência' },
  { internId: 'int-2', date, punches: ['13:00', '17:00', '17:15', '19:15'], status: 'Presente', origin: 'Planilha de frequência' }
]);
