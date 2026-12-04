import { dateFilters, employeeField, managerField, RecordPage, Values } from '../../core/models';
import { dateKey } from '../../core/format';

export const absenceTypes = ['Atestado médico', 'Atestado odontológico', 'Declaração de horas', 'Licença-maternidade', 'Licença', 'Outro afastamento'];
export const isHourly = (values: Values) => values['type'] === 'Declaração de horas';
export const needsLicense = (values: Values) =>
  ['Atestado médico', 'Atestado odontológico', 'Licença-maternidade'].includes(String(values['type']));
const states = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR',
  'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

export const absencesPage: RecordPage = {
  id: 'absences', title: 'Afastamentos', singular: 'afastamento', add: 'Novo afastamento', icon: 'calendar',
  summary: 'Consulte e registre atestados, declarações e licenças dos funcionários.',
  order: 'date', remove: true, defaults: () => ({ date: dateKey(), type: absenceTypes[0] }),
  filters: [
    employeeField, ...dateFilters, { key: 'cid', label: 'CID-10', placeholder: 'Ex. J06.9' },
    { key: 'issuer', label: 'Profissional ou registro', placeholder: 'Nome, CRM ou CRO' }
  ],
  fields: [
    { ...employeeField, wide: true },
    { key: 'type', label: 'Tipo de afastamento', type: 'select', options: absenceTypes, required: true },
    { key: 'control', label: 'Nº de controle' },
    { key: 'date', label: 'Data', type: 'date', required: true },
    { key: 'days', label: 'Quantidade de dias', type: 'number', min: 1, required: true, when: values => !isHourly(values) },
    { key: 'startTime', label: 'Início do período', type: 'time', required: true, when: isHourly },
    { key: 'endTime', label: 'Fim do período', type: 'time', required: true, when: isHourly },
    { key: 'cid', label: 'CID-10' },
    { key: 'issuer', label: 'Profissional ou emitente', required: true },
    { key: 'license', label: 'Número do CRM ou CRO', type: 'digits', required: needsLicense },
    { key: 'licenseState', label: 'UF do registro', type: 'select', options: states, required: values => !!values['license'] },
    managerField,
    { key: 'notes', label: 'Observação', type: 'textarea', wide: true }
  ],
  columns: [
    { key: 'registration', label: 'Matrícula', style: 'secondary' },
    { key: 'employee', label: 'Funcionário', style: 'name' }, { key: 'date', label: 'Data' },
    { key: 'type', label: 'Tipo' }, { key: 'cid', label: 'CID-10' }, { key: 'duration', label: 'Período' }
  ]
};

const warningStatuses = ['Disponível', 'Aplicado', 'Anulado'];
export const warningsPage: RecordPage = {
  id: 'warnings', title: 'Advertências', singular: 'advertência', add: 'Nova advertência', icon: 'alert',
  summary: 'Acompanhe advertências e suspensões e consulte o histórico por funcionário.',
  order: 'date', defaults: () => ({ date: dateKey(), type: 'Advertência', status: warningStatuses[0] }),
  filters: [employeeField, ...dateFilters, { key: 'status', label: 'Status', type: 'select', options: warningStatuses }],
  fields: [
    { ...employeeField, wide: true },
    { key: 'type', label: 'Tipo', type: 'select', options: ['Advertência', 'Suspensão'], required: true },
    { key: 'date', label: 'Data', type: 'date', required: true },
    { key: 'reason', label: 'Motivo', required: true },
    { key: 'status', label: 'Status', type: 'select', options: warningStatuses, required: true },
    managerField,
    { key: 'description', label: 'Descrição', type: 'textarea', wide: true, required: true }
  ],
  columns: [
    { key: 'registration', label: 'Matrícula', style: 'secondary' },
    { key: 'employee', label: 'Funcionário', style: 'name' }, { key: 'date', label: 'Data' },
    { key: 'type', label: 'Tipo' }, { key: 'reason', label: 'Motivo' },
    { key: 'status', label: 'Status', style: 'status' }
  ]
};
