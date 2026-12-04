import { dateKey } from '../../core/format';
import { employeeField, RecordPage, sectorField } from '../../core/models';

export const benefitsPage: RecordPage = {
  id: 'benefits', title: 'Benefícios', singular: 'benefício', add: 'Novo benefício', icon: 'wallet',
  summary: 'Consulte créditos, dias úteis e descontos por período.',
  order: 'reference', remove: true,
  filters: [employeeField, { key: 'reference', label: 'Período de referência', type: 'month' }, sectorField],
  defaults: () => ({ reference: dateKey().slice(0, 7), modality: 'Mensal', schedule: 'Segunda a sexta', cycle: 1 }),
  fields: [
    { ...employeeField, wide: true },
    { key: 'reference', label: 'Período de referência', type: 'month', required: true },
    { key: 'schedule', label: 'Escala de trabalho', type: 'select', options: ['Segunda a sexta', 'Segunda a sábado'], required: true },
    { key: 'modality', label: 'Modalidade', type: 'select', options: ['Diário', 'Semanal', 'Quinzenal', 'Mensal'], required: true },
    { key: 'cycle', label: 'Número do intervalo no mês', type: 'number', min: 1, max: 31, required: true,
      when: values => !!values['modality'] && values['modality'] !== 'Mensal' },
    { key: 'creditDate', label: 'Data do crédito ou da recarga', type: 'date', required: true },
    { key: 'workdays', label: 'Dias úteis', type: 'number', min: 0, max: 31, required: true },
    { key: 'notes', label: 'Observação', type: 'textarea', wide: true }
  ],
  columns: [
    { key: 'registration', label: 'Matrícula', style: 'secondary' },
    { key: 'employee', label: 'Funcionário', style: 'name' },
    { key: 'reference', label: 'Referência' }, { key: 'received', label: 'Dias úteis / recebidos' },
    { key: 'discounted', label: 'Dias descontados' }
  ]
};
