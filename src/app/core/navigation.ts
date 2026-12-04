import { ModuleId, PermissionTarget, Role, UserModule } from './models';

export interface Destination {
  id: ModuleId;
  label: string;
  path: string;
  icon: string;
  pending?: boolean;
}

export const menu: { label: string; icon: string; entries: Destination[] }[] = [
  { label: 'Documentos', icon: 'folder', entries: [
    { id: 'absences', label: 'Afastamentos', path: 'documentos/afastamentos', icon: 'calendar' },
    { id: 'warnings', label: 'Advertências', path: 'documentos/advertencias', icon: 'alert' },
    { id: 'amendments', label: 'Adendos', path: 'documentos/adendos', icon: 'file', pending: true }
  ] },
  { label: 'Colaboradores', icon: 'people', entries: [
    { id: 'employees', label: 'Funcionários', path: 'colaboradores/funcionarios', icon: 'people' },
    { id: 'interns', label: 'Estagiários', path: 'colaboradores/estagiarios', icon: 'cap' },
    { id: 'contractors', label: 'Prestadores de serviço', path: 'colaboradores/prestadores', icon: 'briefcase', pending: true }
  ] },
  { label: 'Controle de Jornada', icon: 'clock', entries: [
    { id: 'punches', label: 'Ponto Diário', path: 'jornada/ponto-diario', icon: 'clock' },
    { id: 'absenteeism', label: 'Absenteísmo', path: 'jornada/absenteismo', icon: 'chart', pending: true },
    { id: 'daysOff', label: 'Folgas', path: 'jornada/folgas', icon: 'calendar', pending: true }
  ] },
  { label: 'Consulta', icon: 'search', entries: [
    { id: 'benefits', label: 'Benefícios', path: 'consulta/beneficios', icon: 'wallet' },
    { id: 'payroll', label: 'Folha de Pagamento', path: 'consulta/folha-de-pagamento', icon: 'file', pending: true }
  ] },
  { label: 'Vagas', icon: 'briefcase', entries: [
    { id: 'vacancies', label: 'Vagas', path: 'vagas', icon: 'briefcase' }
  ] },
  { label: 'Usuários', icon: 'shield', entries: [
    { id: 'users', label: 'Usuários', path: 'usuarios', icon: 'shield' }
  ] },
  { label: 'Sistema', icon: 'settings', entries: [
    { id: 'automations', label: 'Automações', path: 'sistema/automacoes', icon: 'settings', pending: true },
    { id: 'errors', label: 'Log de Erros', path: 'sistema/erros', icon: 'alert', pending: true }
  ] }
];

export const destinations = menu.flatMap(group => group.entries);
export const destination = (id: ModuleId) => destinations.find(entry => entry.id === id)!;
export const userTargets: UserModule[] = ['users.root', 'users.admin', 'users.manager'];
export const targetForRole: Record<Role, UserModule> = {
  Superusuário: 'users.root', Administrador: 'users.admin', Gestor: 'users.manager'
};
export const permissionTargets: { id: PermissionTarget; label: string }[] = [
  ...destinations.flatMap(entry => entry.id === 'users' ? [] : [{ id: entry.id, label: entry.label }]),
  { id: 'users.root', label: 'Usuários · Superusuários' },
  { id: 'users.admin', label: 'Usuários · Administradores' },
  { id: 'users.manager', label: 'Usuários · Gestores' }
];
