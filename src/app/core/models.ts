export type Collection = 'absences' | 'warnings' | 'employees' | 'interns' | 'benefits' | 'vacancies' | 'users' | 'punches';
export type ModuleId = Collection | 'amendments' | 'contractors' | 'absenteeism' | 'daysOff' | 'payroll' | 'automations' | 'errors';
export type Role = 'Superusuário' | 'Administrador' | 'Gestor';
export type UserModule = 'users.root' | 'users.admin' | 'users.manager';
export type PermissionTarget = Exclude<ModuleId, 'users'> | UserModule;
export type Permission = 'read' | 'create' | 'update';
export type Permissions = Partial<Record<PermissionTarget, Permission[]>>;
export type FormValue = string | number | boolean | null;
export type Values = Record<string, FormValue>;

export interface Row {
  id: string;
  values: Values;
  permissions?: Permissions;
  sectors?: string[];
  discounts?: Discount[];
}

export interface Discount {
  date: string;
  reason: string;
}

export interface Attendance {
  internId: string;
  date: string;
  punches: string[];
  status: 'Presente' | 'Falta' | 'Abonado';
  origin: string;
  reason?: string;
}

export type FieldType = 'text' | 'digits' | 'date' | 'month' | 'time' | 'number' | 'email' | 'textarea' | 'select' | 'employee' | 'manager' | 'toggle';

export interface Field {
  key: string;
  label: string;
  type?: FieldType;
  options?: readonly string[];
  catalog?: 'position' | 'sector';
  placeholder?: string;
  required?: boolean | ((values: Values) => boolean);
  when?: (values: Values, editing: boolean) => boolean;
  wide?: boolean;
  min?: number;
  max?: number;
  step?: number;
  pattern?: RegExp;
  locked?: boolean;
}

export interface Column {
  key: string;
  label: string;
  style?: 'name' | 'status' | 'secondary';
}

export interface RecordPage {
  id: Collection;
  title: string;
  summary: string;
  singular: string;
  add: string;
  icon: string;
  filters: readonly Field[];
  fields: readonly Field[];
  columns: readonly Column[];
  defaults?: () => Values;
  order?: string;
  remove?: boolean;
}

export const employeeField: Field = {
  key: 'employeeId', label: 'Funcionário', type: 'employee', required: true
};
export const managerField: Field = { key: 'manager', label: 'Gestor', type: 'manager' };
export const sectorField: Field = {
  key: 'sector', label: 'Setor', type: 'select', catalog: 'sector', required: true
};
export const positionField: Field = {
  key: 'position', label: 'Cargo', type: 'select', catalog: 'position', required: true
};
export const activeField: Field = { key: 'active', label: 'Ativo', type: 'toggle' };
export const endField: Field = {
  key: 'endDate', label: 'Data de desligamento', type: 'date',
  required: true, when: values => values['active'] === false
};
export const dateFilters: Field[] = [
  { key: 'from', label: 'Data inicial', type: 'date' },
  { key: 'to', label: 'Data final', type: 'date' }
];
export const required = (field: Field, values: Values) =>
  typeof field.required === 'function' ? field.required(values) : !!field.required;
