import { employeeField, positionField, RecordPage, sectorField } from '../../core/models';

export const punchStatuses = ['OK', 'Sem registro', 'Falta', 'Atraso', 'Saída antecipada', 'Estouro de pausa',
  'Tempo de pausa inferior', 'Registros incompletos'];

export const punchesPage: RecordPage = {
  id: 'punches', title: 'Ponto Diário', singular: 'registro', add: '', icon: 'clock', order: 'date',
  summary: 'Acompanhe os registros de ponto dos últimos três dias úteis.',
  filters: [
    employeeField, { key: 'date', label: 'Data', type: 'date' },
    { key: 'status', label: 'Status', type: 'select', options: punchStatuses },
    sectorField, { ...positionField, label: 'Função' }
  ],
  fields: [],
  columns: [
    { key: 'registration', label: 'Matrícula', style: 'secondary' }, { key: 'employee', label: 'Funcionário', style: 'name' },
    { key: 'schedule', label: 'Jornada prevista' }, { key: 'punches', label: 'Registros' },
    { key: 'status', label: 'Status', style: 'status' }
  ]
};
