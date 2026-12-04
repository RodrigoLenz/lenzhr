import { dateKey } from '../../core/format';
import { activeField, endField, Field, positionField, RecordPage, sectorField } from '../../core/models';

const name: Field = { key: 'name', label: 'Nome completo', required: true };
const cpf: Field = { key: 'cpf', label: 'CPF', required: true, pattern: /^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/ };
const birth: Field = { key: 'birth', label: 'Data de nascimento', type: 'date', required: true };
export const shifts = ['Manhã', 'Tarde', 'Noite', 'Integral'];

export const employeesPage: RecordPage = {
  id: 'employees', title: 'Funcionários', singular: 'funcionário', add: 'Novo funcionário', icon: 'people',
  summary: 'Gerencie os dados cadastrais, os cargos e os setores dos funcionários.',
  filters: [
    { key: 'name', label: 'Nome', placeholder: 'Buscar por nome' },
    { key: 'registration', label: 'Matrícula', placeholder: 'Código do funcionário' }, sectorField
  ],
  defaults: () => ({ active: true, admission: dateKey() }),
  fields: [
    { key: 'registration', label: 'Matrícula', required: true, pattern: /^\d+$/ },
    name, cpf, birth, { key: 'admission', label: 'Data de admissão', type: 'date', required: true },
    positionField, sectorField, activeField, endField
  ],
  columns: [
    { key: 'registration', label: 'Matrícula', style: 'secondary' },
    { key: 'name', label: 'Nome', style: 'name' }, { key: 'position', label: 'Cargo' }, { key: 'sector', label: 'Setor' }
  ]
};

export const internsPage: RecordPage = {
  id: 'interns', title: 'Estagiários', singular: 'estagiário', add: 'Novo estagiário', icon: 'cap',
  summary: 'Mantenha os dados dos estagiários e acompanhe a frequência de quem utiliza o controle.',
  filters: [{ key: 'name', label: 'Nome', placeholder: 'Buscar por nome' }, sectorField],
  defaults: () => ({ active: true, attendance: false, admission: dateKey() }),
  fields: [
    name, cpf, sectorField, { key: 'shift', label: 'Turno', type: 'select', options: shifts, required: true },
    birth, { key: 'admission', label: 'Data de início', type: 'date', required: true },
    activeField, endField, { key: 'attendance', label: 'Habilitar controle de frequência', type: 'toggle' },
    { key: 'review', label: 'Avaliação do estagiário', type: 'textarea', wide: true, when: (_, editing) => editing }
  ],
  columns: [
    { key: 'name', label: 'Nome', style: 'name' }, { key: 'sector', label: 'Setor' },
    { key: 'present', label: 'Presenças' }, { key: 'absent', label: 'Faltas' }
  ]
};
