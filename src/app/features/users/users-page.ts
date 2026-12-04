import { activeField, RecordPage, Role } from '../../core/models';

export const roles: Role[] = ['Superusuário', 'Administrador', 'Gestor'];
export const usersPage: RecordPage = {
  id: 'users', title: 'Usuários', singular: 'usuário', add: 'Novo usuário', icon: 'shield',
  summary: 'Gerencie acessos, perfis e autorizações de consulta, criação e atualização.',
  defaults: () => ({ active: true, role: 'Gestor' }),
  filters: [
    { key: 'name', label: 'Nome', placeholder: 'Buscar por nome' },
    { key: 'role', label: 'Tipo de acesso', type: 'select', options: roles }
  ],
  fields: [
    { key: 'name', label: 'Nome completo', required: true },
    { key: 'username', label: 'Nome de usuário', placeholder: 'nome.sobrenome', required: true, pattern: /^[a-z0-9]+(?:\.[a-z0-9]+)+$/ },
    { key: 'password', label: 'Senha provisória', locked: true, required: true, pattern: /^[a-zA-Z0-9]{8}$/,
      when: (_, editing) => !editing },
    { key: 'email', label: 'E-mail', type: 'email' },
    { key: 'role', label: 'Tipo de acesso', type: 'select', options: roles, required: true },
    activeField
  ],
  columns: [
    { key: 'name', label: 'Nome', style: 'name' }, { key: 'username', label: 'Nome de usuário' },
    { key: 'role', label: 'Tipo de acesso', style: 'status' }, { key: 'active', label: 'Situação', style: 'status' }
  ]
};
