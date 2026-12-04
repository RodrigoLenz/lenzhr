import { dateFilters, employeeField, managerField, positionField, RecordPage, sectorField } from '../../core/models';
import { shifts } from '../people/people-pages';

const responsible = { ...managerField, label: 'Gestor responsável' };
export const vacancyStatuses = ['Aberto', 'Fechado', 'Documentação pendente', 'Cancelado'];
export const vacanciesPage: RecordPage = {
  id: 'vacancies', title: 'Vagas', singular: 'vaga', add: 'Nova vaga', icon: 'briefcase', order: 'opened', remove: true,
  summary: 'Abra vagas e acompanhe o andamento das posições até o fechamento.',
  defaults: () => ({ reason: 'Aumento do quadro', quantity: 1, status: 'Aberto' }),
  filters: [
    positionField, sectorField, { key: 'status', label: 'Status', type: 'select', options: vacancyStatuses },
    ...dateFilters, responsible,
    { key: 'candidate', label: 'Candidato aprovado', placeholder: 'Buscar candidato' }
  ],
  fields: [
    positionField, { key: 'contract', label: 'Modelo de contrato', type: 'select', options: ['CLT', 'Estágio', 'PJ'], required: true },
    sectorField, { key: 'shift', label: 'Turno', type: 'select', options: shifts, required: true },
    { ...responsible, required: true },
    { key: 'reason', label: 'Motivo', type: 'select', options: ['Aumento do quadro', 'Substituição', 'Transferência'], required: true },
    { ...employeeField, key: 'replacementId', label: 'Colaborador substituído', when: values => values['reason'] === 'Substituição' },
    { key: 'education', label: 'Escolaridade', required: true },
    { key: 'pay', label: 'Remuneração prevista (R$)', type: 'number', min: 0, step: 0.01 },
    { key: 'quantity', label: 'Quantidade de vagas', type: 'number', min: 1, required: true,
      when: (values, editing) => !editing && values['reason'] === 'Aumento do quadro' },
    { key: 'description', label: 'Requisitos ou descrição', type: 'textarea', wide: true, required: true },
    { key: 'status', label: 'Status', type: 'select', options: vacancyStatuses, required: true, when: (_, editing) => editing },
    { key: 'closed', label: 'Data de fechamento', type: 'date', when: (_, editing) => editing,
      required: values => values['status'] === 'Fechado' },
    { key: 'candidate', label: 'Candidato aprovado', when: (_, editing) => editing },
    { key: 'notes', label: 'Observação', type: 'textarea', wide: true, when: (_, editing) => editing }
  ],
  columns: [
    { key: 'opened', label: 'Abertura' }, { key: 'contract', label: 'Modalidade' },
    { key: 'position', label: 'Cargo', style: 'name' }, { key: 'sector', label: 'Setor' },
    { key: 'reason', label: 'Motivo' }, { key: 'status', label: 'Status', style: 'status' }
  ]
};
